import { AutoMovieEngineMath } from "@automovie/engine";
import type { AutoMovieHumanF1ProjectionConstraint } from "../../../generation/AutoMovieHumanF1ProjectionConstraint";

export function solve(
  base: number,
  target: number,
  tolerance: number,
  read: (projection: number) => ISolveReadResult,
): ISolveResult {
  if (
    ![base, target, tolerance].every((x: number): boolean => x > 0)
  )
    throw new Error("projection constraint needs positive inputs");
  const bareTapes: Map<number, number> = new Map();
  function evaluate(p: number): number {
    const value = read(p);
    if (
      Math.abs(value.bust) === Infinity ||
      Math.abs(value.bareBust) === Infinity ||
      value.bust < value.bareBust - tolerance
    )
      throw new Error(
        "native candidate bust/bare tape is unavailable or inconsistent",
      );
    bareTapes.set(p, value.bareBust);
    return value.bust;
  }
  const lo: number = base / 4,
    hi: number = base * 4;
  const probes: ISolveProbe[] = Array.from({ length: 9 }, (_, k: number) => {
    const p: number = lo + ((hi - lo) * k) / 8;
    const value: number = evaluate(p);
    return { p, value, bareBust: bareTapes.get(p)! };
  });
  function observedReason(detail: string): string {
    return (
      detail +
      "; actual finite probes=" +
      JSON.stringify({ base, target, tolerance, probes })
    );
  }
  if (
    probes.some(
      (p, k): boolean => k > 0 && p.value < probes[k - 1]!.value - tolerance,
    )
  )
    throw new Error(
      observedReason(
        "projection response is not monotone on the declared finite bracket probes",
      ),
    );
  const brackets = probes
    .slice(0, -1)
    .map((p, k) => [p, probes[k + 1]!])
    .filter(
      ([a, b]): boolean => (a!.value - target) * (b!.value - target) <= 0,
    );
  const hits = probes.filter(
    (p): boolean => Math.abs(p.value - target) <= tolerance,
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
          ? "no bracket on the declared nine finite probes; this does not prove continuous infeasibility"
          : "multiple projection brackets remain unresolved",
      ),
    };
  const bracket = brackets[0]!;
  const projection: number = AutoMovieEngineMath.bracketedRoot(
    (p: number): number => evaluate(p) - target,
    bracket[0]!.p,
    bracket[1]!.p,
    1e-6,
    64,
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

type ISolveReadResult = AutoMovieHumanF1ProjectionConstraint.ISolveReadResult;

type ISolveResult = AutoMovieHumanF1ProjectionConstraint.ISolveResult;

interface ISolveProbe {
  p: number;
  value: number;
  bareBust: number;
}
