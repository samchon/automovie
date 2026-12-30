import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/**
 * The length of a sloped piece over its level run.
 *
 * @param run The dimension of the level run.
 * @param angle The dimension of the slope from level, inside a quarter turn.
 * @returns The declared length.
 */
export function inclined<D extends string>(
  run: D,
  angle: D,
): IAutoMovieModelDeclaration.ITriangle<D> {
  return { type: "incline", projection: run, angle, axis: "along" };
}
