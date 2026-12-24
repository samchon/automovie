import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryHumanoidRomOperations as Rom,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITravelClock } from "./ITravelClock";
import type { ITravelLeg } from "./ITravelLeg";

// ozz-animation 744eb9d9, samples/foot_ik/sample_foot_ik.cc:349-380,
// src/animation/runtime/ik_two_bone_job.cc:164-220 and
// test/animation/runtime/ik_two_bone_job_tests.cc:264-365.
// In the canonical standing frame +Z selects the forward knee branch.
// The ankle's own offset from the floor is measured separately per leg.
export function prepareTravelLeg(
  clock: Pick<ITravelClock, "entry" | "advance" | "together">, bones: IAutoMovieResolvedBones, side: AutoMovieHumanSide,
): ITravelLeg | null {
  const hip: IAutoMovieVector3 | undefined = bones[Index[`${side}UpperLeg`]]?.worldPosition;
  const knee: IAutoMovieVector3 | undefined = bones[Index[`${side}LowerLeg`]]?.worldPosition;
  const ankle: IAutoMovieVector3 | undefined = bones[Index[`${side}Foot`]]?.worldPosition;
  if (
    !hip ||
    !knee ||
    !ankle ||
    !(hip.y > knee.y &&
    knee.y > ankle.y &&
    ankle.y > 0)
  )
    return null;
  const thigh: number = V.distance(hip, knee);
  const shank: number = V.distance(knee, ankle);
  const reach: number = thigh + shank;
  const vertical: number = hip.y - ankle.y;
  // Rotate once into the direction of travel. The same reach sphere
  // and derivative then apply to backward and lateral steps.
  const dx = ankle.x - hip.x, dz = ankle.z - hip.z;
  const axis = clock.together;
  const lateral: number = axis ? axis.z * dx - axis.x * dz : dx;
  const fore: number = axis ? axis.x * dx + axis.z * dz : dz;
  // Intersect the outer reach sphere with the vertical at the ankle.
  // The mid-foot frame keeps each foot within half an advance of its
  // rest station even as the swinging foot passes the planted one.
  function depth(offset: number): number {
    const ratio: number = Math.hypot(lateral, offset) / reach;
    return reach * Math.sqrt((1 - ratio) * (1 + ratio));
  }
  const furthest: number = Math.abs(fore) + clock.advance / 2;
  const shallowest: number = depth(furthest);
  if (!(reach <= Number.MAX_VALUE && shallowest > 0)) return null;
  const pole: IAutoMovieVector3 = { ...hip, z: hip.z + thigh };
  const difference = (shank - thigh) * (shank + thigh);
  return {
    ankle: Q.rotateVector(clock.entry.rotation, ankle),
    pole: Q.rotateVector(clock.entry.rotation, pole),
    vertical, fore, minimum: Math.abs(thigh - shank),
    dropLimit: Math.max(0, vertical - shallowest), slopeLimit: furthest / shallowest, depth,
    pitch(offset, height) {
      // Law of cosines at the ankle in the knee's bend plane. Include lateral
      // hip-ankle offset in the 3D span so a straight leg never reports phantom bend.
      const ahead = fore + offset;
      const span = Math.hypot(lateral, ahead, height);
      const cosine = (span * span + difference) / (2 * span * shank);
      const shin = Math.acos(Math.max(-1, Math.min(1, cosine))) - Math.atan2(ahead, height);
      return Math.max(0, shin / Q.DEG2RAD - Rom.ANKLE_DORSIFLEXION.unloaded);
    },
  };
}
