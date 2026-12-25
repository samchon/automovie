import type { IAutoMovieRootSearch } from "@automovie/interface";

import { searchIllinoisRoot } from "./searchIllinoisRoot";

/**
 * Find a bracketed root of a total function, or null without a sign change.
 * Past the last step it is the last estimate.
 */
export function findIllinoisRoot(
  f: (x: number) => number,
  a: number,
  b: number,
  tolerance: number,
  iterations: number,
): number | null {
  // A total function cannot report an evaluation failure.
  const found: IAutoMovieRootSearch = searchIllinoisRoot(
    f,
    a,
    b,
    tolerance,
    iterations,
  );
  if (typeof found.value === "number") return found.value;
  return found.value.type === "limit" ? found.value.at : null;
}
