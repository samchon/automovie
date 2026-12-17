import type {
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

/** Read the prepared parts of accepted outcomes, in the order they write. */
export function readHumanLayers(
  outcomes: readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[],
): IAutoMovieMotionHumanPreparedPart[] {
  return outcomes.map(
    (
      outcome: IAutoMovieMotionHumanAuthoring.IPartOutcome,
    ): IAutoMovieMotionHumanPreparedPart =>
      "success" in outcome ? outcome.value! : outcome,
  );
}
