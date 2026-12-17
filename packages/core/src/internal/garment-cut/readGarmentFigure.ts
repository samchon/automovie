import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieVector2,
} from "@automovie/interface";

/**
 * Read a figure where the unknowns have the given values.
 *
 * FreeSewing 8a8de5a271 (MIT), `packages/core/src/point.mjs`, `dx`, `dy` and
 * `dist`: distances are signed along an axis, from the first point.
 */
export function readGarmentFigure(
  figure: IAutoMovieGarmentDeclaration.Coordinate,
  unknowns: Readonly<Record<string, number>>,
  point: (point: IAutoMovieGarmentDeclaration.Point) => IAutoMovieVector2,
): number {
  if (typeof figure === "number") return figure;
  let sum: number = figure.at;
  for (const [id, share] of Object.entries(figure.plus ?? {}))
    sum += share * (unknowns[id] ?? NaN);
  for (const { measure, from, to, times } of figure.of ?? []) {
    const a: IAutoMovieVector2 = point(from);
    const b: IAutoMovieVector2 = point(to);
    const x: number = b.x - a.x;
    const y: number = b.y - a.y;
    sum += times * (measure === "x" ? x : measure === "y" ? y : Math.hypot(x, y));
  }
  return sum;
}
