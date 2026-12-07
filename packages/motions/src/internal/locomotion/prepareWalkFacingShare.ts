import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPrepareWalkFacingShareWay as IShareWay } from "./IPrepareWalkFacingShareWay";
import { WALK_FACING_BACKWARD } from "./WALK_FACING_BACKWARD";

/**
 * The share of its walking speed and step a walk keeps going a way it does
 * not face.
 * Parameter body: The body.
 * Returns: The share, in (0, 1], by the state the walk starts from, whose
 * feet's midpoint is where the way and the facing are read; the walk's points,
 * its first `via` or `to`; which way the body faces; and the forward gait's
 * longest step, metres.
 */
export function prepareWalkFacingShare(
  body: IAutoMovieMotionHumanBody,
): (
  entry: IAutoMovieMotionHumanEntryState,
  way: IShareWay,
  facing: IAutoMovieMotionHumanWalkFacing.IFacing,
  longest: number,
) => number {
  const apart: number =
    Math.abs(body.rest[AutoMovieEngineBoneIndex.leftFoot]!.x) +
    Math.abs(body.rest[AutoMovieEngineBoneIndex.rightFoot]!.x);
  return (entry, way, facing, longest) => {
    const from: IAutoMovieVector3 = {
      x: (entry.feet.left.ankle.x + entry.feet.right.ankle.x) / 2,
      y: 0,
      z: (entry.feet.left.ankle.z + entry.feet.right.ankle.z) / 2,
    };
    const first: IAutoMovieVector3 = way.via?.[0] ?? way.to;
    if (Math.hypot(first.x - from.x, first.z - from.z) < 1e-6) return 1;
    const goes: number = Math.atan2(first.x - from.x, first.z - from.z);
    const faces: number =
      facing.type === "yaw"
        ? (facing.yaw * Math.PI) / 180
        : Math.atan2(facing.toward.x - from.x, facing.toward.z - from.z) +
          ((facing.turn ?? 0) * Math.PI) / 180;
    const off: number = goes - faces;
    const across: number = Math.min(1, apart / longest);
    return (
      Math.cos(off) ** 2 * (Math.cos(off) >= 0 ? 1 : WALK_FACING_BACKWARD) +
      Math.sin(off) ** 2 * across
    );
  };
}
