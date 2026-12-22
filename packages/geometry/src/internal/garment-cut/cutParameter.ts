import type {
  IAutoMovieCurveLengthQuadrature64,
  IAutoMovieVector2,
} from "@automovie/interface";

import { measure } from "../curve/engineCurveLengthQuadrature64/measure";
import { polynomialUnitRoots } from "../exact-polynomials/polynomialUnitRoots";
import { cutPoint } from "./cutPoint";

// GarmentCode d44962997902 pygarment/garmentcode/edge.py:516–547
// distinguishes arc fractions from parameter fractions. On a coordinate
// cut, isolate all roots including tangencies before selecting the point.
export function cutParameter(
  control: readonly IAutoMovieVector2[],
  mode: "x" | "y" | "length" | "fraction",
  amount: number,
): number | undefined {
  if (mode === "x" || mode === "y") {
    const a: number = control[0]![mode];
    const b: number = control[1]![mode];
    const c: number = control[2]![mode];
    const roots: number[] = polynomialUnitRoots(control.length === 3
      ? [a - amount, 2 * (b - a), a - 2 * b + c]
      : [a - amount, 3 * (b - a), 3 * (a - 2 * b + c), control[3]![mode] - a + 3 * (b - c)]);
    return roots.length === 1 ? roots[0] : undefined;
  }
  const degree: number = control.length - 1;
  const velocities: IAutoMovieVector2[] = control.slice(1).map(
    (p: IAutoMovieVector2, i: number): IAutoMovieVector2 => ({
      x: degree * (p.x - control[i]!.x), y: degree * (p.y - control[i]!.y),
    }),
  );
  const total: number | undefined = length(1);
  if (total === undefined || total <= 0 || total === Infinity) return undefined;
  const target: number = mode === "length" ? amount : amount * total;
  if (target < 0 || target > total) return undefined;
  if (target === total || target === 0) return target / total;
  let low: number = 0;
  let high: number = 1;
  // An inner station must resolve more accurately than the length equation
  // containing it. Use arc speed for Newton and keep a bisection bracket.
  let t: number = 0.5;
  for (;;) {
    const distance: number | undefined = length(t);
    if (distance === undefined || distance < 0) return undefined;
    if (Math.abs(distance - target) <= Number.EPSILON * total) return t;
    if (t === low || t === high) return Math.abs(distance - target) <= 2e-12 ? t : undefined;
    if (distance < target) low = t;
    else high = t;
    const d = cutPoint(velocities, t);
    const next: number = t - (distance - target) / Math.hypot(d.x, d.y);
    t = next > low && next < high ? next : (low + high) / 2;
  }

  // SciPy e29dcb65a204 scipy/optimize/_zeros_py.py:10,109 uses
  // 2e-12 as the scalar root tolerance. Apply it to distance in metres.
  function length(end: number): number | undefined {
    // The quadrature preserves derivative units. These derivatives are in
    // metres. Refine until both integrals agree within the root tolerance.
    for (let intervals: number = 1; intervals <= 65536; intervals *= 2) {
      const result: IAutoMovieCurveLengthQuadrature64.IMeasureResult = measure([{
        domain: { start: 0, end },
        derivative(t: number): [number, number, number] {
          const p: IAutoMovieVector2 = cutPoint(velocities, t);
          return [p.x, p.y, 0];
        },
      }], intervals, false);
      if (result.collapsedNode || result.overflowedDerivative || result.overflowedContribution ||
          result.underflowingContribution) return undefined;
      if (Math.abs(result.fineMm - result.coarseMm) <= 2e-12) return result.fineMm;
    }
    return undefined;
  }
}
