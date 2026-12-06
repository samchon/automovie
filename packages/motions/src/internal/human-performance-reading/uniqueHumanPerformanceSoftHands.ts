import type { IAutoMovieMotionHumanPerformanceSoft } from "@automovie/interface";

/**
 * The hands of a list of holds, each once, in the order of their first ones.
 */
function hands(
  holds: readonly IAutoMovieMotionHumanPerformanceSoft.IHand[],
): readonly IAutoMovieMotionHumanPerformanceSoft.IHand[] {
  return holds.filter(
    (
      { person, side }: IAutoMovieMotionHumanPerformanceSoft.IHand,
      i: number,
    ): boolean =>
      holds.findIndex(
        (other: IAutoMovieMotionHumanPerformanceSoft.IHand): boolean =>
          other.person === person && other.side === side,
      ) === i,
  );
}

export { hands as uniqueHumanPerformanceSoftHands };
