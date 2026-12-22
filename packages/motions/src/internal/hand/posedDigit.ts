import type { IAutoMovieMotionHumanHandSequencePose } from "@automovie/interface";

/** One digit's authored flexion from the knuckle to the tip and its spread, degrees. */
export function posedDigit(
  digit: IAutoMovieMotionHumanHandSequencePose["digit"],
  flexion: readonly [number, number, number],
  spread?: number,
): IAutoMovieMotionHumanHandSequencePose {
  return spread === undefined
    ? { type: "pose", digit, flexion }
    : { type: "pose", digit, flexion, spread };
}
