import type { IAutoMovieVector2 } from "@automovie/interface";

import { measure } from "../curve/engineCurveLengthQuadrature64/measure";
import { polynomialUnitRoots } from "../exact-polynomials/polynomialUnitRoots";
import { weldDistance } from "../mesh-topology/weldDistance";
import { cutLength } from "./cutLength";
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
    const roots: number[] = polynomialUnitRoots(
      control.length === 3
        ? [a - amount, 2 * (b - a), a - 2 * b + c]
        : [
            a - amount,
            3 * (b - a),
            3 * (a - 2 * b + c),
            control[3]![mode] - a + 3 * (b - c),
          ],
    );
    return roots.length === 1 ? roots[0] : undefined;
  }
  const degree: number = control.length - 1;
  const velocities: IAutoMovieVector2[] = control.slice(1).map(
    (p: IAutoMovieVector2, i: number): IAutoMovieVector2 => ({
      x: degree * (p.x - control[i]!.x),
      y: degree * (p.y - control[i]!.y),
    }),
  );
  // No arc is longer than the polygon of its control points, so its rounding is not either.
  const near: number = weldDistance(cutLength(control));
  const total: number | undefined = length(0, 1);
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
    const distance: number | undefined = length(0, t);
    if (distance === undefined || distance < 0) return undefined;
    if (Math.abs(distance - target) <= Number.EPSILON * total) return t;
    if (t === low || t === high)
      return Math.abs(distance - target) <= near ? t : undefined;
    if (distance < target) low = t;
    else high = t;
    const d = cutPoint(velocities, t);
    const next: number = t - (distance - target) / Math.hypot(d.x, d.y);
    t = next > low && next < high ? next : (low + high) / 2;
  }

  // Halve a stretch until one and two Gauss rules on it agree within its share of
  // the rounding. Only the stretch around a cusp is halved often, and there the
  // error falls with the square of its width, so the halving ends by itself.
  function length(start: number, end: number): number | undefined {
    const { coarseMm, fineMm, ...failures } = measure(
      [
        {
          domain: { start, end },
          derivative(t: number): [number, number, number] {
            const p: IAutoMovieVector2 = cutPoint(velocities, t);
            return [p.x, p.y, 0];
          },
        },
      ],
      1,
      false,
    );
    if (Object.values(failures).includes(true)) return undefined;
    if (Math.abs(fineMm - coarseMm) <= near * (end - start)) return fineMm;
    const middle: number = (start + end) / 2;
    const [low, high] = [length(start, middle), length(middle, end)];
    return low === undefined || high === undefined ? undefined : low + high;
  }
}
