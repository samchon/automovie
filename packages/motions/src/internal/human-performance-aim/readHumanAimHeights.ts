import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformanceAim,
} from "@automovie/interface";

/**
 * The heights of a `none` target's lines on a virtual opponent of the
 * performer's own build, world metres: the thigh's middle, where a low kick
 * lands; the chest joint; and the chin, whose mandible's lower border lies at
 * about the third cervical vertebra (Gray's Anatomy), the middle of the
 * cervical spine between the neck's base and the head joint.
 * Parameter body: The performer's body.
 * Returns: The three lines' heights.
 */
export function readHumanAimHeights(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanPerformanceAim.IOwn["heights"] {
  return {
    low: body.measure.hipHeight - body.measure.thigh / 2,
    middle: body.measure.chestHeight,
    high: (body.measure.neckHeight + body.measure.headHeight) / 2,
  };
}
