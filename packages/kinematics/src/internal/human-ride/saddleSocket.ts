import { AutoMovieGeometryBoneIndex as Index } from "@automovie/geometry";
import type { IAutoMovieResolvedBones } from "@automovie/interface";

import { rigSite, type IRig } from "../performance/retainedRigs";

/** Express the front edge of the saddle in rider space. The lower of the
 * ischia and posterior thighs bears the load. Use the same knee clearance
 * and rear margin as the seated entry contract in seatStation. */
export function saddleSocket(
  rig: IRig,
  bones: IAutoMovieResolvedBones,
  depth?: number,
) {
  const seat = rigSite(rig, bones, "seat");
  if (!seat || depth === undefined) return seat;
  const hip = bones[Index.leftUpperLeg]?.worldPosition;
  const knee = bones[Index.leftLowerLeg]?.worldPosition;
  const radius = rig.measures?.get("thighRadius");
  if (!hip || !knee || radius === undefined) return undefined;
  const thigh = Math.hypot(knee.x - hip.x, knee.y - hip.y, knee.z - hip.z);
  const setback = Math.min(
    thigh - 0.05 + hip.z - seat.position.z,
    depth - 0.02,
  );
  if (!(setback > 0 && Number.isFinite(setback))) return undefined;
  return {
    rotation: seat.rotation,
    position: {
      x: seat.position.x,
      y: Math.min(seat.position.y, hip.y - radius),
      z: seat.position.z + setback,
    },
  };
}
