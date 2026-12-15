import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import type { AutoMovieHumanF1SourceScope } from "../../../generation/f1/AutoMovieHumanF1SourceScope";

/**
 * Resolve a conic family's kept wall station interval and cap/angular-sampling
 * scope prior to lofting (`Derived`: strict interval ordering and cap boundary
 * selection).
 */
export function resolveHumanSourceScope(
  family: IAutoMovieHumanConicLoft.IFamily,
  scope: AutoMovieHumanF1SourceScope.Scope,
): AutoMovieHumanF1SourceScope.IResult {
  const from: number = family.knots[0]!;
  const last: number = family.knots.at(-1)!;
  const until: number =
    scope.kind === "arm"
      ? Math.min(last, scope.until)
      : scope.kind === "hand" || scope.kind === "leg"
        ? (family.tips?.[1]?.from ?? last)
        : last;
  if (until <= from) throw new Error("production wall scope must be ordered");
  let result: IAutoMovieHumanConicLoft.IFamily = family;
  if (scope.kind === "arm" || scope.kind === "hand" || scope.kind === "leg")
    result = {
      ...family,
      tips: [
        scope.kind === "hand" ? null : (family.tips?.[0] ?? null),
        scope.kind === "arm" ? null : (family.tips?.[1] ?? null),
      ],
      ...(scope.turn === undefined ? {} : { turn: scope.turn }),
    };
  else if (scope.kind === "trunk" || scope.kind === "nose")
    result = { ...family, phase: scope.phase };
  return { family: result, wallDomain: [from, until] };
}
