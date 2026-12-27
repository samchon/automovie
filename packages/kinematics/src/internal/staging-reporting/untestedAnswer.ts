import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingOutcomeUndecided,
} from "@automovie/interface";

/** Tell that a part of a statement was not tested, and what it lacks. */
export function untestedAnswer(
  interval: IAutoMovieMotionInterval,
  part: string | null,
  missing: string,
  local?: IAutoMovieStagingOutcomeUndecided.ILocal,
): IAutoMovieStagingAnswer {
  return {
    interval,
    part,
    outcome: local
      ? { type: "undecided", termination: "stalled", reason: missing, local }
      : { type: "untested", missing },
    worst: null,
  };
}
