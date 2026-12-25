import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";

/**
 * Count the coordinates of each joint that a pose may choose. A joint that follows others
 * has none, and an axis without travel is none.
 */
export function modelFreedoms(
  joints: IAutoMovieModelProducts["joints"],
  laws: readonly Pick<IJointLaw, "id">[],
): IAutoMovieModelProducts["freedoms"] {
  const led: ReadonlySet<string> = new Set(laws.map(({ id }) => id));
  return Object.fromEntries(joints.map(({ id, axes }): [string, number] =>
    [id, led.has(id) ? 0 : axes.filter(({ range }) => range === null || range[0] < range[1]).length]));
}
