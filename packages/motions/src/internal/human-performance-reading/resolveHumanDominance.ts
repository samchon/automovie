import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanDominance,
  IAutoMovieMotionHumanPerformer,
} from "@automovie/interface";

/**
 * A performer's dominant hand and foot with their defaults filled: the right
 * hand when none is given, and the foot on the hand's side when none is given
 * (`IAutoMovieMotionHumanPerformer.dominance`).
 */
export function resolveHumanDominance(
  performer: Pick<IAutoMovieMotionHumanPerformer, "dominance">,
): IAutoMovieMotionHumanDominance {
  const hand: AutoMovieHumanSide = performer.dominance?.hand ?? "right";
  return { hand, foot: performer.dominance?.foot ?? hand };
}
