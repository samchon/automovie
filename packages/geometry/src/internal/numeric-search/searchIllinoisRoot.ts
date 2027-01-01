import type { IAutoMovieRootSearch } from "@automovie/interface";

import { foldRootSearch } from "./bracketedSearch/foldRootSearch";
import { refuseRootSearch } from "./refuseRootSearch";

/**
 * Search a bracket for a root by the steps of `bracketedRootSearch`, stopping
 * at the first reading within the residual tolerance. An end `a` that is near
 * enough is the root, and `b` is then not read.
 *
 * A reading of null ends the search. So do `iterations` steps, which is told
 * with the last argument and what is left of the bracket.
 */
export function searchIllinoisRoot(
  f: (x: number) => number | null,
  a: number,
  b: number,
  tolerance: number,
  iterations: number,
): IAutoMovieRootSearch {
  // Negative limits are outside the admitted domain; NaN and +Infinity retain
  // their IEEE comparison behavior (NaN never accepts, +Infinity accepts the first finite reading).
  if (tolerance < 0)
    throw new Error("A bracketed root needs a nonnegative tolerance");
  /** A reading that is near enough counts as the root itself. */
  function met(value: number): number {
    return Math.abs(value) <= tolerance ? 0 : value;
  }
  const r0: number | null = f(a);
  if (r0 === null) return refuseRootSearch({ type: "evaluation", at: a }, a);
  const fa: number = met(r0);
  if (fa === 0) return { success: true, value: a };
  const r1: number | null = f(b);
  if (r1 === null) return refuseRootSearch({ type: "evaluation", at: b }, b);
  const fb: number = met(r1);
  if (fb !== 0 && fa > 0 === fb > 0)
    return refuseRootSearch({ type: "bracket" }, { a, b, fa, fb });
  return foldRootSearch<null>(
    (x: number): readonly [number | null, null] => {
      if (x === a) return [fa, null];
      if (x === b) return [fb, null];
      const value: number | null = f(x);
      return [value === null ? null : met(value), null];
    },
    null,
    a,
    b,
    Number.MIN_VALUE,
    iterations,
    false,
  ).search;
}
