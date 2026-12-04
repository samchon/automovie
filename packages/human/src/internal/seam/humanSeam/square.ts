import type { IAutoMovieHumanSeamConstruction } from "@automovie/interface";

export function square(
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
