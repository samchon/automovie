import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/**
 * Heights above a ring's canvas. The first rope at the greatest level carries
 * the public grip, even when a lower rope comes later in the order.
 */
export function declareRopeLevels(levels: readonly number[]) {
  type Expression = IAutoMovieModelDeclaration.IArithmetic<never>;
  let highest: Expression = { operator: "max", left: 0, right: 0 };
  const rises = levels.map((level): Expression => {
    const before = highest;
    highest = { operator: "max", left: before, right: level };
    return { operator: ">", left: level, right: before };
  });
  return {
    highest,
    grips: rises.map((rise, index): Expression => ({
      operator: "*",
      left: rise,
      right: {
        operator: "-",
        left: 1,
        right: { operator: ">", left: highest, right: levels[index]! },
      },
    })),
  };
}
