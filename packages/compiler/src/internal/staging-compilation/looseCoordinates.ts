import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { looseLinks } from "./looseLinks";

/**
 * Numbers of the coordinates whose joint moves by its mechanics, rising.
 *
 * @param part Number of one loose part, or `null` for all of the rig.
 */
export function looseCoordinates(
  rig: IAutoMovieResolvedRig,
  part: number | null = null,
): readonly number[] {
  return looseLinks(rig, part).flatMap((link) => {
    const { first, count } = rig.links[link]!;
    return Array.from({ length: count }, (_, index) => first + index);
  });
}
