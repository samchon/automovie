import type { IAutoMovieHumanArmPrior } from "@automovie/interface";

import type { IHumanHandBranch } from "./IHumanHandBranch";
import { buildHumanHandBranch } from "./buildHumanHandBranch";

/**
 * Reuse only the last successful ring. The published prior can change in
 * place, so compare the projected section and ellipse by value. Valley and
 * web controls act downstream and never enter the shared table.
 */
export const readHumanHandBranch: (
  slice: readonly number[],
  thenar: IAutoMovieHumanArmPrior.IThenar,
) => IHumanHandBranch = ((): (
  slice: readonly number[],
  thenar: IAutoMovieHumanArmPrior.IThenar,
) => IHumanHandBranch => {
  let previous: IHumanHandBranch | undefined;
  let last: readonly number[] = [];
  return (
    slice: readonly number[],
    thenar: IAutoMovieHumanArmPrior.IThenar,
  ): IHumanHandBranch => {
    const key: number[] = [
      thenar.b, thenar.c, thenar.width, thenar.depth, thenar.soft, ...slice,
    ];
    if (
      previous !== undefined &&
      last.length === key.length &&
      key.every((value: number, i: number): boolean => Object.is(value, last[i]))
    )
      return previous;
    const ring: IHumanHandBranch = buildHumanHandBranch(slice, thenar);
    last = key;
    previous = ring;
    return ring;
  };
})();
