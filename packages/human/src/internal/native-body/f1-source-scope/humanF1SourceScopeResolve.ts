import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import type { AutoMovieHumanF1SourceScope } from "../../../generation/AutoMovieHumanF1SourceScope";

/** Resolve the same cap/kept-wall request for the source producer and its independent reader. */
export function humanF1SourceScopeResolve(family: IAutoMovieHumanConicLoft.IFamily, scope: Scope): IResult {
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

type Scope = AutoMovieHumanF1SourceScope.Scope;

type IResult = AutoMovieHumanF1SourceScope.IResult;
