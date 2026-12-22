import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import { aerialExterior } from "./aerialExterior";

const QUARTER: number = Math.PI / 2;

/**
 * How far backward a body turns so that its hips reach the ground first.
 *
 * Turned back by `t`, a ball at height `y` and depth `z` has its lowest point at
 * `y cos t + z sin t - r`. It stays above a ball of the hips outside one arc of
 * `t`, which two balls decide in closed form. The hips lead most safely in the
 * middle of the widest arc that every other part leaves open.
 *
 * @param twist The turn about the body's long axis made on the way.
 * @returns Turns backward, up to a quarter, or null without the measured body.
 */
export function aerialHipTurn(rig: IRig, joints: readonly IAutoMovieJointPose[], twist: Rotation): number | null {
  const exterior = aerialExterior(rig, joints);
  if (!exterior) return null;
  const { bones, balls } = exterior;
  // The hips reach down to the middle of each thigh.
  function seat(point: Vector): boolean {
    return (["left", "right"] as const).some((side) => {
      const hip = bones[Index[`${side}UpperLeg`]]?.worldPosition;
      const knee = bones[Index[`${side}LowerLeg`]]?.worldPosition;
      return !!hip && !!knee && V.distance(point, hip) < V.distance(point, knee);
    });
  }
  const placed = balls.map(({ bone, point, radius }) => ({ radius, point: Q.rotateVector(twist, point),
    hips: bone === "hips" || (bone.endsWith("UpperLeg") && seat(point)) }));
  let widest = { from: QUARTER, to: QUARTER };
  for (const low of placed) {
    if (!low.hips) continue;
    const closed: { from: number; to: number }[] = [];
    for (const other of placed) {
      if (other.hips) continue;
      const y: number = low.point.y - other.point.y, z: number = low.point.z - other.point.z;
      const size: number = Math.hypot(y, z);
      // The other ball is lower while cos(t - peak) exceeds this ratio.
      const ratio: number = (low.radius - other.radius) / size;
      if (ratio >= 1) continue;
      const peak: number = Math.atan2(z, y);
      const half: number = Math.acos(Math.max(-1, ratio));
      for (const turn of [-1, 0, 1]) closed.push({
        from: peak - half + turn * 2 * Math.PI, to: peak + half + turn * 2 * Math.PI });
    }
    let from: number = 0;
    for (const arc of [...closed.sort((a, b) => a.from - b.from), { from: QUARTER, to: QUARTER }]) {
      const to: number = Math.min(QUARTER, arc.from);
      if (to - from > widest.to - widest.from) widest = { from, to };
      from = Math.max(from, arc.to);
    }
  }
  return (widest.from + widest.to) / 2 / (2 * Math.PI);
}
