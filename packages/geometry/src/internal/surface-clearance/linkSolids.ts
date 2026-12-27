import type {
  IAutoMovieRigLink,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import type { IOutsideSolid } from "./IOutsideSolid";
import { prepareOutside } from "./prepareOutside";

/** Prepare convex outside-distance queries for every link of a rig. */
export function linkSolids(
  links: readonly IAutoMovieRigLink[],
): ReadonlyMap<string, readonly IOutsideSolid[]> {
  return new Map(
    links.map((link: IAutoMovieRigLink): [string, readonly IOutsideSolid[]] => [
      link.id,
      link.solids.flatMap(
        (solid: IAutoMovieRigSolid): readonly IOutsideSolid[] => {
          const distance = prepareOutside(solid);
          return distance === null ? [] : [{ id: solid.id, distance, solid }];
        },
      ),
    ]),
  );
}
