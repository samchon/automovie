import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { sameInput } from "../span-recalling/sameInput";

/** A material can give another friction while sliding, even when its static value was written verbatim. */
export function sameDeclaration(
  a: IAutoMovieResolvedStatement,
  b: IAutoMovieResolvedStatement,
): boolean {
  return Object.is(a.rank, b.rank) &&
    Object.is(a.materialFriction, b.materialFriction) &&
    sameInput(a.statement, b.statement, "declaration");
}
