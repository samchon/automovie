/**
 * Evaluate the C2 quartic upper envelope of `max(x, 0)` and its first two
 * derivatives over the symmetric transition band `[-radius, +radius]`.
 *
 * Mathematical basis (`Derived`):
 * - On `(-r, r)` with `t = x / r`, the unique symmetric degree-4 polynomial
 *   matching `|x|` through second order at `t = ±1` is
 *   `a(x) = r * (3/8 + 3 t^2 / 4 - t^4 / 8)`, giving
 *   `f(x) = (x + a(x)) / 2`, `f'(x) = (1 + (3/2) t - (1/2) t^3) / 2`,
 *   `f''(x) = (3 / (4 r)) * (1 - t^2)`.
 * - Because `f''(x) > 0` on `(-r, r)`, `f` is convex everywhere, strictly
 *   dominates `max(x, 0)` on `(-r, r)` (reaching `3 r / 16` at `x = 0`), and
 *   matches `0` for `x <= -r` and `x` for `x >= r` through second order.
 *
 * @param x Signed displacement demand, mm.
 * @param radius Positive half-width of the C2 transition band, mm.
 * @returns `[value, firstDerivative, secondDerivative]`.
 */
export function humanSmoothPositiveJet(
  x: number,
  radius: number,
): [number, number, number] {
  if (radius <= 0)
    throw new Error("thigh separation smoothing radius must be positive");
  if (x <= -radius) return [0, 0, 0];
  if (x >= radius) return [x, 1, 0];
  const t: number = x / radius;
  const t2: number = t * t;
  return [
    (x + radius * (3 / 8 + (3 * t2) / 4 - (t2 * t2) / 8)) / 2,
    (1 + (3 * t) / 2 - (t * t2) / 2) / 2,
    ((3 / 4) * (1 - t2)) / radius,
  ];
}
