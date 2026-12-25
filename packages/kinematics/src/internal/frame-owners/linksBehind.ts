import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { looseLinks } from "../loose-running/looseLinks";

/**
 * Numbers of the links that hang on a joint that moves by its mechanics.
 *
 * @param part Number of one loose part, or `null` for all of the rig.
 */
export function linksBehind(
  rig: IAutoMovieResolvedRig,
  part: number | null = null,
): ReadonlySet<number> {
  return new Set(
    looseLinks(rig, part).flatMap((link) =>
      Array.from(
        { length: rig.links[link]!.last - link + 1 },
        (_, index) => link + index,
      ),
    ),
  );
}
