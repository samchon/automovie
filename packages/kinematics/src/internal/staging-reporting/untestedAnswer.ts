import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingAnswer,
} from "@automovie/interface";

/** Tell that a part of a statement was not tested, and what it lacks. */
export function untestedAnswer(
  interval: IAutoMovieMotionInterval,
  part: string | null,
  missing: string,
): IAutoMovieStagingAnswer {
  return {
    interval,
    part,
    outcome: { type: "untested", missing },
    worst: null,
  };
}
