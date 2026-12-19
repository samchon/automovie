import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

/**
 * Bind an occurrence for a named side, or for each side a rule can pick, which
 * the compiler reads as the action is entered.
 */
export function bindBySide<Phase extends string, Alias extends string = never>(
  side: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule,
  bind: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanBinding<Phase, Alias>,
): IAutoMovieMotionHumanBinding<Phase, Alias> {
  return typeof side === "string"
    ? bind(side)
    : { sided: { by: side, left: bind("left"), right: bind("right") } };
}
