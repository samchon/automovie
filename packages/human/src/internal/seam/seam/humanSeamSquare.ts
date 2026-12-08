import type { IAutoMovieHumanSeamConstruction } from "@automovie/interface";

/**
 * A chart direction leaving a curve on a surface square to it on the skin
 * (J4 in the surface's chart): `w = D1 + beta c'` with
 * `beta = -<D1, c'> / <c', c'>` in the first fundamental form
 * `[E, F, G]` of the chart's two coordinates, so `w` is `D1` with its part
 * along the curve removed in the metric of the skin, not of the chart.
 *
 * A chart whose coordinates differ in scale (phase in radians against
 * station in mm) turns a direction square in the chart far off square on
 * the skin; near where the curve runs along one coordinate the turned
 * direction then swings through a right angle within a tiny step. Here
 * `alpha = 1` keeps `w` on `D1`'s side of the curve.
 *
 * @param metric `[E, F, G]`: dot products of the surface's derivatives
 *   along the first and second chart coordinates.
 * @param cross `D1`, a chart direction across the curve on the side to leave toward.
 * @param along `c'`, the curve's chart tangent.
 * @returns `w` in the same chart coordinates.
 */
export function humanSeamSquare(
  metric: IAutoMovieHumanSeamConstruction.SquareMetric,
  cross: IAutoMovieHumanSeamConstruction.SquareCross,
  along: IAutoMovieHumanSeamConstruction.SquareAlong,
): IAutoMovieHumanSeamConstruction.SquareResult {
  const [E, F, G] = metric;
  function inner(
    a: readonly [number, number],
    b: readonly [number, number],
  ): number {
    return E * a[0] * b[0] + F * (a[0] * b[1] + a[1] * b[0]) + G * a[1] * b[1];
  }
  const length: number = inner(along, along);
  const beta: number = length > 0 ? -inner(cross, along) / length : 0;
  return [cross[0] + beta * along[0], cross[1] + beta * along[1]];
}
