import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import type { AutoMovieHumanF1SourceScope } from "../../../generation/f1/AutoMovieHumanF1SourceScope";
import { resolveHumanSourceScope } from "../source-scope/resolveHumanSourceScope";

/** Resolve the same cap/kept-wall request for the source producer and its independent reader. */
export function humanF1SourceScopeResolve(
  family: IAutoMovieHumanConicLoft.IFamily,
  scope: AutoMovieHumanF1SourceScope.Scope,
): AutoMovieHumanF1SourceScope.IResult {
  return resolveHumanSourceScope(family, scope);
}
