import type { IAutoMovieModelPlace, IAutoMovieModelProducts } from "@automovie/interface";

/**
 * Count the coordinates of each joint that a pose may choose. A joint that follows others
 * has none, and an axis without travel is none.
 */
export function modelFreedoms(
  joints: IAutoMovieModelProducts["joints"],
  affordances: readonly Pick<IAutoMovieModelPlace, "follows" | "id">[],
): IAutoMovieModelProducts["freedoms"] {
  const led: ReadonlySet<string> = new Set(affordances.flatMap(({ id, follows }) => (follows ? [id] : [])));
  return Object.fromEntries(joints.map(({ id, axes }): [string, number] =>
    [id, led.has(id) ? 0 : axes.filter(({ range }) => range === null || range[0] < range[1]).length]));
}
