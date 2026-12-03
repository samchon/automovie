import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * How much of its speed and step a walk keeps when the body does not face the
 * way it goes: all of it forward, `BACKWARD` going backward, and going sideways
 * the step that does not cross the feet, the feet's rest separation, blended by
 * the squared cosine and sine of the angle between the way and the facing at
 * the walk's start. The cadence is the gait's own either way.
 */

/*
 * The share of the forward walking speed a backward walk keeps: the ratio of
 * the backward to the forward walk-to-run transition speeds of the same young
 * adults, 1.58 +/- 0.16 against 1.99 +/- 0.20 m/s (Hreljac et al. 2005, J
 * Sports Sci Med 4:446, 12 adults on a treadmill); cadence is the same either
 * way (Laufer 2005, J Gerontol A 60:627, 30 young adults on a walkway), so
 * the stride carries the ratio.
 */
export const WALK_FACING_BACKWARD: number = 1.58 / 1.99;

interface IShareWay {
  to: IAutoMovieVector3;
  via?: readonly IAutoMovieVector3[];
}

/*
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
