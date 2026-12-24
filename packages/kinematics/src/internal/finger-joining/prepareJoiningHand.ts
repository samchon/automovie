import {
  AutoMovieGeometryHumanoidJointAxes as Axes,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame as RestFrames } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieAngleRange,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieResult,
  IAutoMovieSkeleton,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { prepareDigitRig } from "../human-digit/prepareDigitRig";
import type { IPowerLink } from "../human-power-grip/IPowerLink";
import { bindPowerDigits } from "../human-power-grip/bindPowerDigits";
import { motionFailure } from "../motion/motionFailure";
import type { IBodyGeometry } from "../performance/IBodyGeometry";
import type { IRig } from "../performance/retainedRigs";
import type { IJoiningDigit } from "./IJoiningDigit";
import type { IJoiningHand } from "./IJoiningHand";
import type { IJoiningLink } from "./IJoiningLink";

const ORIGIN: Vector = { x: 0, y: 0, z: 0 };
const HAND: Frame = { position: ORIGIN, rotation: Q.identity() };
const STILL: IAutoMovieAngleRange = { min: 0, max: 0 };

/** Take a hand off its arm and measure what closing it moves. */
export function prepareJoiningHand(
  rig: Pick<IRig, "skeleton" | "geometry" | "segments" | "profile">,
  side: AutoMovieHumanSide,
): IAutoMovieResult<IJoiningHand, IAutoMovieCompilerFinding, null> {
  const geometry: IBodyGeometry | undefined = rig.geometry ??
    rig.segments ??
    rig.profile;
  const skeleton: IAutoMovieSkeleton | undefined = rig.skeleton;
  if (!geometry || !skeleton) return motionFailure("motion.hand", "reference", side, "measured digit solids",
    "The joining hand has no retained phalanges.", [side]);
  const bound = bindPowerDigits(skeleton, geometry.segments, side);
  if (!bound.success) return bound;
  const root: Bone = `${side}Hand`;
  const solids: readonly Physics.SegmentDistance[] = (geometry.segments.find((
    { bone },
  ) => bone === root)?.shapes ?? [])
    .map((shape) => Physics.preparePhysicalShapeSegmentDistance(shape)(HAND));
  // A segment always touches what it is joined to, and what the body's own table leaves out.
  const joined = new Set<string>(
    [...bound.value.values()].map((links) => links[0]!.record.bone),
  );
  for (const { a, b } of geometry.collisionExclusions ?? []) {
    if (a === root) joined.add(b);
    if (b === root) joined.add(a);
  }
  return {
    success: true,
    value: {
      side,
      digits: new Map(
        [...bound.value].map(([digit, links]) => [
          digit,
          joiningDigit(skeleton, links),
        ]),
      ),
      palm: {
        meets: (bone) => solids.length > 0 && !joined.has(bone),
        distance: (a, b) =>
          solids.reduce((least, read) => Math.min(least, read(a, b)), Infinity),
      },
      knuckle: bound.value.get("Middle")![0]!.record.rest.translation,
    },
  };
}

function joiningDigit(
  skeleton: IAutoMovieSkeleton,
  bound: readonly IPowerLink[],
): IJoiningDigit {
  const links: IJoiningLink[] = bound.map(({ record, capsule, clamp }) => {
    const range = Rom.readJointRomConstraint(record.bone, record.constraint);
    const { points: [a, b], radius } = Physics.modelSolidCore(capsule);
    // A capsule may be drawn from either end. The one at the joint comes first.
    const core: readonly [Vector, Vector] = V.length(a!) <= V.length(b!) ? [a!, b!] : [b!, a!];
    return { bone: record.bone, core, radius, clamp,
      flexion: range?.flexion ?? STILL, abduction: range?.abduction ?? STILL, twist: range?.twist ?? STILL };
  });
  const chain: IAutoMovieSkeleton = {
    id: skeleton.id,
    bones: bound.map(({ record }, i) =>
      i === 0 ? { ...record, parent: null } : record,
    ),
  };
  const pose = prepareDigitRig(chain, links.map(({ bone }) => bone), Axes, RestFrames)
    .preparePose({ skeleton: skeleton.id, root: Transform.of(ORIGIN, Q.identity()), joints: [] });
  const levers: readonly (readonly number[])[] = links.map((_, joint) => {
    let length: number = 0;
    return links.map(({ core: [a, b] }, j) => {
      if (j < joint) return 0;
      if (j > joint) length += V.length(bound[j]!.record.rest.translation);
      return length + Math.max(V.length(a), V.length(b));
    });
  });
  return {
    links,
    levers,
    place(joints: readonly IAutoMovieJointPose[]) {
      const bones = pose([...joints]);
      return links.map(({ bone, core: [a, b] }) => {
        const place = Rigid.preparePoint(Rigid.bone(bones[Index[bone]]!));
        return [place(a), place(b)] as const;
      });
    },
  };
}
