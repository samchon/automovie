import { AutoMovieEngineMath } from "@automovie/engine";

import type { AutoMovieHumanF1ProjectionConstraint } from "../../../generation/AutoMovieHumanF1ProjectionConstraint";
import type { IHumanProjectionConstraintParams } from "./IHumanProjectionConstraintParams";

/**
 * Invert a monotone scalar bust-tape response against a locked-field
 * projection parameter on an injectable finite candidate domain
 * `[base * minRatio, base * maxRatio]`.
 *
 * Mathematical basis (`Derived` root inversion with `ESTIMATE` bracket grid):
 * - Evaluates `probeCount` uniform probes across `[lo, hi]`, enforces physical
 *   consistency `bust >= bareBust - tolerance` (the outer tape cannot be
 *   shorter than the bare trunk tape at the same plane), and enforces
 *   monotonicity `bust(p_k) >= bust(p_{k-1}) - tolerance`.
 * - Rejects unidentifiable multi-hit plateaus, reports unavailability when no
 *   unique bracket exists, and solves a unique sign-change bracket via
 *   `AutoMovieEngineMath.bracketedRoot` followed by an exact residual postcheck.
 */
export function solveHumanProjectionConstraint(
  base: number,
  target: number,
  tolerance: number,
  read: (
    projection: number,
  ) => AutoMovieHumanF1ProjectionConstraint.ISolveReadResult,
  params: IHumanProjectionConstraintParams,
): AutoMovieHumanF1ProjectionConstraint.ISolveResult {
  if (!(base > 0 && target > 0 && tolerance > 0))
    throw new Error("projection constraint needs positive inputs");
  if (
    !(params.minRatio > 0 && params.maxRatio > params.minRatio) ||
    params.probeCount < 2 ||
    !(params.rootTolerance > 0) ||
    params.maxIterations < 1
  )
    throw new Error(
      "projection constraint requires valid positive bracket and solver parameters",
    );
  const bareTapes: Map<number, number> = new Map();
  function evaluate(p: number): number {
    const value: AutoMovieHumanF1ProjectionConstraint.ISolveReadResult =
      read(p);
    if (value.bust < value.bareBust - tolerance)
      throw new Error(
        "native candidate bust/bare tape is unavailable or inconsistent",
      );
    bareTapes.set(p, value.bareBust);
    return value.bust;
  }
  const lo: number = base * params.minRatio;
  const hi: number = base * params.maxRatio;
  const spans: number = params.probeCount - 1;
  const probes: IProbe[] = Array.from(
    { length: params.probeCount },
    (_: unknown, k: number): IProbe => {
      const p: number = lo + ((hi - lo) * k) / spans;
      const value: number = evaluate(p);
      return { p, value, bareBust: bareTapes.get(p)! };
    },
  );
  function observedReason(detail: string): string {
    return (
      detail +
      "; actual finite probes=" +
      JSON.stringify({ base, target, tolerance, probes })
    );
  }
  if (
    probes.some(
      (p: IProbe, k: number): boolean =>
        k > 0 && p.value < probes[k - 1]!.value - tolerance,
    )
  )
    throw new Error(
      observedReason(
        "projection response is not monotone on the declared finite bracket probes",
      ),
    );
  const brackets: (readonly [IProbe, IProbe])[] = probes
    .slice(0, -1)
    .map(
      (p: IProbe, k: number): readonly [IProbe, IProbe] =>
        [p, probes[k + 1]!] as const,
    )
    .filter(
      ([a, b]: readonly [IProbe, IProbe]): boolean =>
        (a.value - target) * (b.value - target) <= 0,
    );
  const hits: IProbe[] = probes.filter(
    (p: IProbe): boolean => Math.abs(p.value - target) <= tolerance,
  );
  if (hits.length > 1)
    return {
      status: "unavailable",
      projection: null,
      actual: null,
      reason: observedReason(
        "multiple candidate projections meet the tape tolerance; projection is not identified",
      ),
    };
  if (hits.length === 1)
    return {
      status: "resolved",
      projection: hits[0]!.p,
      actual: hits[0]!.value,
      reason: null,
    };
  if (brackets.length !== 1)
    return {
      status: "unavailable",
      projection: null,
      actual: null,
      reason: observedReason(
        brackets.length === 0
          ? "no bracket on the declared finite probes; this does not prove continuous infeasibility"
          : "multiple projection brackets remain unresolved",
      ),
    };
  const bracket: readonly [IProbe, IProbe] = brackets[0]!;
  const projection: number = AutoMovieEngineMath.bracketedRoot(
    (p: number): number => evaluate(p) - target,
    bracket[0].p,
    bracket[1].p,
    params.rootTolerance,
    params.maxIterations,
  );
  const actual: number = evaluate(projection);
  return {
    status: Math.abs(actual - target) <= tolerance ? "resolved" : "unavailable",
    projection,
    actual,
    reason:
      Math.abs(actual - target) <= tolerance
        ? null
        : observedReason(
            "projection root residual exceeds the declared tape tolerance",
          ),
  };
}

interface IProbe {
  readonly p: number;
  readonly value: number;
  readonly bareBust: number;
}
