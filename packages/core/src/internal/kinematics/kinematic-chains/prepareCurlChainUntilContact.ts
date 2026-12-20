import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryJointRomOperations,
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryPhysicalGeometryOperations,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySkeletonBonesOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieJointPose,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareClampJointToSkeletonOf } from "../../joint-rom/prepareClampJointToSkeletonOf";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
const prepareResolvePose = SharedKinematics.prepareResolvePose;

import type { DigitColliderGap } from "../digit-fit/DigitColliderGap";
import { prepareCurlColliderGap } from "../digit-fit/prepareCurlColliderGap";

import { CURL_CLEARED } from "./CURL_CLEARED";
import { CURL_HALVINGS } from "./CURL_HALVINGS";
import type { ICurlChain } from "./ICurlChain";
import type { ICurlInput } from "./ICurlInput";
import type { ICurlLink } from "./ICurlLink";
import type { ICurlReading } from "./ICurlReading";
import { validateCurlChain } from "./validateCurlChain";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const ROM_TOLERANCE = AutoMovieGeometryJointRomOperations.ROM_TOLERANCE;
const bracketedCrossing = AutoMovieGeometryMath.bracketedCrossing;
const preparePhysicalShapeBounds = AutoMovieGeometryPhysics.preparePhysicalShapeBounds;
const segmentBoxBound = AutoMovieGeometryPhysicalGeometryOperations.segmentBoxBound;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;
const add = AutoMovieGeometryVector3.add;
const distance = AutoMovieGeometryVector3.distance;
const indexResolvedBones = AutoMovieGeometryKinematicsOperations.indexResolvedBones;

export function prepareCurlChainUntilContact(
  input: ICurlInput,
): (
  posed: IAutoMoviePose,
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
) => IAutoMovieCurlChainUntilContact.IResult {
  const step: number = input.step ?? 1;
  if (step <= 0) throw new Error("A curl step must be positive");
  const chains: readonly ICurlChain[] = input.chains.map(
    (
      chain: IAutoMovieCurlChainUntilContact.IInput["chains"][number],
    ): ICurlChain => {
      // The chain's bones by their fixed index.
      const member: boolean[] = [];
      for (const bone of chain.bones) member[BONE_INDEX[bone]] = true;
      return {
        ...chain,
        member,
        fits:
          chain.radii.length === chain.bones.length &&
          chain.radii.every((radius: number): boolean => radius > 0),
        links: chain.bones.map(
          (bone: AutoMovieHumanoidBone): ICurlLink => ({
            bone,
            index: BONE_INDEX[bone],
            clamp: prepareClampJointToSkeletonOf(
              bone,
              input.skeleton,
            ),
          }),
        ),
      };
    },
  );
  const raw: ((pose: IAutoMoviePose) => IAutoMovieResolvedBone[]) | undefined =
    input.resolution === undefined
      ? prepareResolvePose(
          input.skeleton,
          input.jointAxes,
          input.restFrames,
          input.topology,
        )
      : undefined;
  return (
    posed: IAutoMoviePose,
    colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  ): IAutoMovieCurlChainUntilContact.IResult => {
    const count: number = colliders.length;
    let margins: Float64Array | undefined;
    for (let c: number = 0; c < count; ++c) {
      const collider: IAutoMovieCurlChainUntilContact.ICollider = colliders[c]!;
      validateCurlChain(collider.shape);
      const margin: number = collider.clearance ?? 0;
      if (!Number.isFinite(margin) || margin < 0)
        throw new RangeError("A curl obstacle needs a finite nonnegative clearance");
      if (margin > 0) (margins ??= new Float64Array(count))[c] = margin;
    }
  // Each collider's gap to a phalanx of a given bone and radius, prepared on
  // its shape, rest overlap and frame.
    const distances: ((
    bone: AutoMovieHumanoidBone,
    radius: number,
  ) => DigitColliderGap)[] = colliders.map(
    (
      collider: IAutoMovieCurlChainUntilContact.ICollider,
    ): ((bone: AutoMovieHumanoidBone, radius: number) => DigitColliderGap) =>
      prepareCurlColliderGap(
        collider.shape,
        collider.restOverlap,
      )(collider.frame),
  );

  // FCL's distance broad phase (`segmentBoxBound`): a collider whose box
  // lies no nearer a phalanx's box than the least gap found so far cannot
  // lower it, so its exact distance is not read, and the nearest box is
  // read first. The gap read is the least of those read, the same value to
  // the bit. A collider with a rest overlap reads a composite of several
  // distances (`curlColliderGap`) and is always read.
    const boxes: (IAutoMoviePhysicalShapeBounds.IResult | null)[] =
    colliders.map(
      (
        collider: IAutoMovieCurlChainUntilContact.ICollider,
      ): IAutoMoviePhysicalShapeBounds.IResult | null =>
        collider.restOverlap === undefined ||
        collider.shape.kind !== "capsule"
          ? preparePhysicalShapeBounds(
              collider.shape,
            )(collider.frame)
          : null,
    );
  // Each bone's joint, the last record of a repeated bone, and the bones'
  // indices in the order the pose lists them; a curled joint the pose lacks
  // follows.
    const joints: (IAutoMovieJointPose | undefined)[] = [];
    const listed: number[] = [];
    function set(index: number, joint: IAutoMovieJointPose): void {
      if (joints[index] === undefined) listed.push(index);
      joints[index] = joint;
    }
    for (const joint of posed.joints) set(BONE_INDEX[joint.bone], joint);
    function listedJoints(): IAutoMovieJointPose[] {
      return listed.map((index: number): IAutoMovieJointPose => joints[index]!);
    }

  // The pose with one joint at a trial flexion.
    function tried(
      link: ICurlLink,
      flexion: number,
      member?: readonly boolean[],
    ): IAutoMovieJointPose[] {
      const previous: IAutoMovieJointPose | undefined = joints[link.index];
      const trial: IAutoMovieJointPose = {
        bone: link.bone,
        flexion,
        abduction: previous?.abduction ?? 0,
        twist: previous?.twist ?? 0,
      };
      const out: IAutoMovieJointPose[] = [];
      for (let i: number = 0; i < listed.length; ++i) {
        const idx: number = listed[i]!;
        if (member === undefined || member[idx] === true)
          out.push(idx === link.index ? trial : joints[idx]!);
      }
      if (
        previous === undefined &&
        (member === undefined ||
        member[link.index] === true)
      )
        out.push(trial);
      return out;
    }
    const bounds: Float64Array = new Float64Array(count);
    const reports: IAutoMovieCurlChainUntilContact.IChainResult[] = [];

    for (const chain of chains) {
      if (!chain.fits)
      throw new Error(
        "A curled chain needs one positive radius for each of its bones",
      );
      const flexion: number[] = [];

    // Each collider's gap to each phalanx of the chain, by the phalanx's
    // bone and radius. A separation is the Minkowski sum with a ball:
    // use the enlarged phalanx radius in both broad and narrow phases.
      const gaps: readonly (readonly DigitColliderGap[])[] = distances.map(
      (
        prepared: (
          bone: AutoMovieHumanoidBone,
          radius: number,
        ) => DigitColliderGap,
        c: number,
      ): readonly DigitColliderGap[] =>
        chain.bones.map(
          (bone: AutoMovieHumanoidBone, i: number): DigitColliderGap =>
            prepared(bone, chain.radii[i]! + (margins?.[c] ?? 0)),
        ),
    );

    // Admit the first actual trial, after its original overwrite. Earlier
    // admission could expose an initial record that this trial replaces.
      const opening: ICurlLink | undefined = chain.links[0];
      const fixed: IAutoMovieSkeletonPoseResolution.IOverlayReader | undefined =
      opening === undefined
        ? undefined
        : input.resolution?.preparePose(
            {
              ...posed,
              joints: tried(opening, joints[opening.index]?.flexion ?? 0),
            },
            chain.bones,
          );

    // The gap of the phalanges from the k-th onward under the current angles
    // with joint k at a trial flexion, and the farthest point of those
    // phalanges from joint k, metres. Flexing joint k turns them rigidly
    // about it, so that distance is the same at every trial angle.
      function read(k: number, angle: number): ICurlReading {
        const resolved: IAutoMovieResolvedBones =
        fixed === undefined
          ? indexResolvedBones(
              raw!({ ...posed, joints: tried(chain.links[k]!, angle) }),
            )
          : fixed.resolveMap(tried(chain.links[k]!, angle, chain.member));
        let least: number = Infinity;
        let pivot: IAutoMovieVector3 | undefined;
        let far: number = 0;
        for (let i: number = k; i < chain.bones.length; i++) {
          const from: IAutoMovieResolvedBone | undefined =
          resolved[chain.links[i]!.index];
          if (from === undefined)
          throw new Error(
            `A curled chain needs the resolvable bone ${chain.bones[i]}`,
          );
          const next: ICurlLink | undefined = chain.links[i + 1];
          const to: IAutoMovieVector3 =
          next === undefined
            ? add(
                from.worldPosition,
                rotateVector(from.worldRotation, chain.tip),
              )
            : (resolved[next.index]?.worldPosition ?? from.worldPosition);
        // Each phalanx stops at its own capsule's surface.
          const radius: number = chain.radii[i]!;
          const a: IAutoMovieVector3 = from.worldPosition;
          let first: number = -1;
          let nearest: number = Infinity;
          for (let c: number = 0; c < count; c++) {
            const box: IAutoMoviePhysicalShapeBounds.IResult | null = boxes[c]!;
            const bound: number =
            box === null
              ? -Infinity
              : segmentBoxBound(box, a, to) - (radius + (margins?.[c] ?? 0));
            bounds[c] = bound;
            if (bound < nearest) {
              nearest = bound;
              first = c;
            }
          }
          if (first >= 0)
          least = Math.min(
            least,
            gaps[first]![i]!(a, to),
          );
          for (let c: number = 0; c < count; c++)
          if (c !== first && bounds[c]! < least)
            least = Math.min(least, gaps[c]![i]!(a, to));
          if (pivot === undefined) pivot = from.worldPosition;
          far = Math.max(
          far,
          distance(from.worldPosition, pivot),
          distance(to, pivot),
        );
        }
        return { gap: least, reach: far };
      }
      function gap(k: number, angle: number): number {
        return read(k, angle).gap;
      }

      for (let k: number = 0; k < chain.bones.length; k++) {
        const { bone, index, clamp }: ICurlLink = chain.links[k]!;
        const current: IAutoMovieJointPose = joints[index] ?? {
        bone,
        flexion: 0,
        abduction: 0,
        twist: 0,
      };
        const start: number = current.flexion ?? 0;
      // A bone without a declared range turns at most half a revolution, past
      // which a phalanx would fold back through its own parent.
        const limit: number = Math.min(
          start + 180,
          clamp({ ...current, flexion: start + 180 }).flexion ?? start,
        );
        let angle: number = start;
        const started: ICurlReading = read(k, start);
        let open: number = started.gap;
        if (open > 0) {
          let lo: number = start;
          let hi: number | undefined;
          let closed: number = 0;
        // How far a degree of this joint moves its phalanges at most,
        // metres: the joint composes its flexion as one axis factor whose
        // rig angle is the clinical one less its neutral, so a degree turns
        // them about the joint by a degree's radians, and a chord is shorter
        // than its arc.
          const rate: number = (started.reach * Math.PI) / 180;
        // The last step read, and whether `lo` is a step after it.
          let last: number = start;
          let unread: boolean = false;
          for (
          let a: number = Math.min(limit, start + step);
          ;
          a = Math.min(limit, a + step)
        ) {
          // A joint already past its range steps back to it, so the turn
          // is the angle's change either way.
            if (Math.abs(a - last) * rate < open - CURL_CLEARED) {
              lo = a;
              unread = true;
              if (a >= limit) break;
              continue;
            }
            const here: number = gap(k, a);
            if (here <= 0) {
              hi = a;
              closed = here;
              break;
            }
            lo = a;
            open = here;
            last = a;
            unread = false;
            if (a >= limit) break;
          }
          if (hi !== undefined && unread) open = gap(k, lo);
          if (hi !== undefined) {
          // The bracket [lo, hi] holds a positive gap at lo and a
          // non-positive one at hi, and is closed to the width `HALVINGS`
          // bisections would leave. The gap is continuous in the angle, so
          // false position closes it in fewer readings and bisection
          // whatever width that leaves (`bracketedCrossing`); the scan's two
          // end readings are not read again.
            lo = bracketedCrossing({
            f: (a: number): number => gap(k, a),
            past: (here: number): boolean => here <= 0,
            low: lo,
            high: hi,
            known: { low: open, high: closed },
            tolerance: Math.max(
              (hi - lo) * powBinary64(2, -CURL_HALVINGS),
              ROM_TOLERANCE,
            ),
          }).low;
          }
          angle = lo;
        }
        set(index, { ...current, bone, flexion: angle });
        flexion.push(angle);
      }
      const final: number = gap(0, joints[chain.links[0]!.index]!.flexion ?? 0);
      reports.push({ bones: chain.bones, flexion, gap: final });
    }
    return { pose: { ...posed, joints: listedJoints() }, chains: reports };
  };
}
