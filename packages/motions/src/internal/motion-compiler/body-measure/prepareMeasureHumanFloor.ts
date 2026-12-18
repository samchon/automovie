import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

/** Bind the ankle height and read the floor under the lower entered foot. */
export function prepareMeasureHumanFloor(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
): (feet: IAutoMovieMotionHumanEntryState["feet"]) => number {
  const ankleHeight: number = body.measure.ankleHeight;
  return (feet: IAutoMovieMotionHumanEntryState["feet"]): number =>
    Math.min(feet.left.ankle.y, feet.right.ankle.y) - ankleHeight;
}
