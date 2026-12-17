import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartSided,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

/** State one operation for both sides and let the rule pick the one that acts. */
export function actBySide<Instant extends string>(
  by: IAutoMovieMotionHumanSideRule,
  act: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>,
): IAutoMovieMotionHumanPartSided<Instant> {
  return { type: "sided", by, left: act("left"), right: act("right") };
}
