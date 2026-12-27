import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { equalValues } from "../records/equalValues";

/** A material can give another friction while sliding, even when its static value was written verbatim. */
export function sameDeclaration(
  a: IAutoMovieResolvedStatement,
  b: IAutoMovieResolvedStatement,
): boolean {
  return a.rank === b.rank &&
    a.materialFriction === b.materialFriction &&
    equalValues(a.statement, b.statement);
}
