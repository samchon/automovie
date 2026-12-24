import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { refuseLeastWork } from "./refuseLeastWork";

/** Say why the rates of a frame have no bound over an interval. */
export function refuseFrameVariation(
  { start, end }: IAutoMovieMotionInterval,
  reason: string,
): IAutoMovieStagingResult<never> {
  return refuseLeastWork("AutoMovieKinematicsFrameVariation.bound", {
    kind: "unsupported",
    value: `${start} to ${end} s`,
    expected: "Two frames that joints carry, and an interval inside one piece of every curve above them",
    reason,
    fix: "Give the curves of every body above both frames, and cut the interval at their knots.",
  });
}
