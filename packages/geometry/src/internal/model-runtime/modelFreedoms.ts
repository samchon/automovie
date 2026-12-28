import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { statedPoseCouplings } from "./statedPoseCouplings";

/**
 * Count the coordinates of each joint that a pose may choose. A joint that follows others
 * has none, and an axis without travel is none.
 */
export function modelFreedoms(
  joints: IAutoMovieModelProducts["joints"],
  laws: readonly Pick<IJointLaw, "id">[],
  statedRig?: IAutoMovieModelProducts.IStatedRig | null,
): IAutoMovieModelProducts["freedoms"] {
  const led: Set<string> = new Set(laws.map(({ id }) => id));
  for (const { id } of statedPoseCouplings(joints, statedRig, led)) led.add(id);
  return Object.fromEntries(joints.map(({ id, axes }): [string, number] =>
    [id, led.has(id) ? 0 : axes.filter(({ range }) => range === null || range[0] < range[1]).length]));
}
