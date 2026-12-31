import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { collectStatedFollowers } from "./collectStatedFollowers";

/**
 * Count the coordinates of each joint that a pose may choose. A joint that follows others
 * has none, and an axis without travel is none.
 */
export function modelFreedoms(
  joints: IAutoMovieModelProducts["joints"],
  laws: readonly Pick<IJointLaw, "id">[],
  statedRig?: IAutoMovieModelProducts.IStatedRig | null,
): IAutoMovieModelProducts["freedoms"] {
  const led = new Set<string>();
  for (const law of laws) led.add(law.id);
  collectStatedFollowers(joints, statedRig, led);
  return Object.fromEntries(joints.map(({ id, axes }): [string, number] => {
    let free = 0;
    if (!led.has(id))
      for (const { range } of axes)
        if (range === null || range[0] < range[1]) ++free;
    return [id, free];
  }));
}
