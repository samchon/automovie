import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Place the middle of the neck between the joint at its root and the one under
 * the skull. The forms of the trunk and of the head count it as a bone's end,
 * because the skin of the neck changes there from the shoulders' to the jaw's.
 */
export function placeHumanNeckMiddle(
  root: AutoMovieVector3Tuple,
  atlas: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return AutoMovieGeometrySolidVector.combine([
    [1 - SHARE, root],
    [SHARE, atlas],
  ]);
}

/** ESTIMATE: read on one woman, whose neck bends within half a millimetre of this place. */
const SHARE: number = 0.49;

export namespace placeHumanNeckMiddle {
  /** Recover the same joint under the skull from the last two points of the trunk. */
  export const atlas = (
    root: AutoMovieVector3Tuple,
    middle: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple =>
    AutoMovieGeometrySolidVector.add(root, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(middle, root), 1 / SHARE));
}
