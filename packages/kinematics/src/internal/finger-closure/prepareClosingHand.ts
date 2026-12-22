import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryHumanoidJointAxes as Axes,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame as RestFrames } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  AutoMovieHumanSide,
  IAutoMovieAngleRange,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { prepareDigitRig } from "../human-digit/prepareDigitRig";
import { prepareFitDigitToTarget } from "../human-digit/prepareFitDigitToTarget";
import { bindPowerDigits } from "../human-power-grip/bindPowerDigits";
import type { IPowerLink } from "../human-power-grip/IPowerLink";
import { motionFailure } from "../motion/motionFailure";
import type { IBodyGeometry } from "../performance/IBodyGeometry";
import type { IRig } from "../performance/retainedRigs";
import type { IClosingDigit } from "./IClosingDigit";
import type { IClosingHand } from "./IClosingHand";
import type { IClosingLink } from "./IClosingLink";

const ORIGIN: Vector = { x: 0, y: 0, z: 0 };
const HAND: Frame = { position: ORIGIN, rotation: Q.identity() };
const STILL: IAutoMovieAngleRange = { min: 0, max: 0 };

/** Take a hand off its arm and measure what closing it moves. */
export function prepareClosingHand(
  rig: Pick<IRig, "skeleton" | "geometry" | "segments" | "profile">,
  side: AutoMovieHumanSide,
): IAutoMovieResult<IClosingHand, IAutoMovieCompilerFinding, null> {
  const geometry: IBodyGeometry | undefined = rig.geometry ?? rig.segments ?? rig.profile;
  const skeleton: IAutoMovieSkeleton | undefined = rig.skeleton;
  if (!geometry || !skeleton) return motionFailure("motion.hand", "reference", side, "measured digit solids",
    "The closing hand has no retained phalanges.", [side]);
  const bound = bindPowerDigits(skeleton, geometry.segments, side);
  if (!bound.success) return bound;
  const root: Bone = `${side}Hand`;
  const solids = (geometry.segments.find(({ bone }) => bone === root)?.shapes ?? [])
    .map((shape) => Physics.preparePhysicalShapeSegmentDistance(shape)(HAND));
  // A segment always touches what it is joined to, and what the body's own table leaves out.
  const joined = new Set<string>([...bound.value.values()].map((links) => links[0]!.record.bone));
  for (const { a, b } of geometry.collisionExclusions ?? []) {
    if (a === root) joined.add(b);
    if (b === root) joined.add(a);
  }
  const digits: IClosingHand["digits"] = new Map([...bound.value].map(([digit, links]) => [digit, closingDigit(skeleton, links)]));
  return { success: true, value: {
    side, digits,
    reach: Math.max(...[...digits].map(([digit, { links, levers }]) =>
      V.length(bound.value.get(digit)![0]!.record.rest.translation) + levers[0]!.at(-1)! + links.at(-1)!.radius)),
    palm: {
      flesh: true,
      meets: (bone) => solids.length > 0 && !joined.has(bone),
      distance(a, b) {
        let least: number = Infinity;
        for (const read of solids) least = Math.min(least, read(a, b));
        return least;
      },
    },
    knuckle: bound.value.get("Middle")![0]!.record.rest.translation,
  } };
}

function closingDigit(skeleton: IAutoMovieSkeleton, bound: readonly IPowerLink[]): IClosingDigit {
  const links: IClosingLink[] = bound.map(({ record, capsule, clamp }) => {
    const range = Rom.readJointRomConstraint(record.bone, record.constraint);
    const { points: [a, b], radius } = Physics.modelSolidCore(capsule);
    return { bone: record.bone, core: [a!, b!], radius, clamp,
      flexion: range?.flexion ?? STILL, abduction: range?.abduction ?? STILL, twist: range?.twist ?? STILL };
  });
  const names: readonly Bone[] = links.map(({ bone }) => bone);
  const chain: IAutoMovieSkeleton = { id: skeleton.id,
    bones: bound.map(({ record }, i) => i === 0 ? { ...record, parent: null } : record) };
  const rig = prepareDigitRig(chain, names, Axes, RestFrames);
  const root = Transform.of(ORIGIN, Q.identity());
  const pose = rig.preparePose({ skeleton: skeleton.id, root, joints: [] });
  const last: IClosingLink = links.at(-1)!;
  const fit = prepareFitDigitToTarget({ skeleton: chain, bones: [...names], rig, restFrames: RestFrames,
    effector: { bone: last.bone, point: last.core[1], normal: { x: 0, y: 1, z: 0 } },
    pointTolerance: Film.FILM_REFINEMENT });
  const levers: readonly (readonly number[])[] = links.map((_, joint) => {
    let length: number = 0;
    return links.map(({ core: [a, b] }, j) => {
      if (j < joint) return 0;
      if (j > joint) length += V.length(bound[j]!.record.rest.translation);
      return length + Math.max(V.length(a), V.length(b));
    });
  });
  function place(joints: readonly IAutoMovieJointPose[]): readonly (readonly [Vector, Vector])[] {
    const bones = pose([...joints]);
    return links.map(({ bone, core: [a, b] }) => {
      const world = Rigid.preparePoint(Rigid.bone(bones[Index[bone]]!));
      return [world(a), world(b)] as const;
    });
  }
  return { links, levers, place,
    aim: (joints, point) => fit({ skeleton: skeleton.id, root, joints: [...joints] }, point).joints };
}
