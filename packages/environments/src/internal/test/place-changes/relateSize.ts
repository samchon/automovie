import type { IAutoMovieWorldBounds } from "@automovie/interface";

import type { IPlaceRelation } from "./IPlaceRelation";
import { findPlacement } from "./findPlacement";
import { placePath } from "./placePath";
import { readRestExtent } from "./readRestExtent";

/** The own size of a placed thing, by which a drawn one is known again. */
export function relateSize(path: readonly string[]): IPlaceRelation {
  return {
    name: `size of ${placePath(path)}`,
    read: (place) => {
      const thing = findPlacement(place, path);
      const box: IAutoMovieWorldBounds | null = thing ? readRestExtent(place, thing) : null;
      return (
        box &&
        (["x", "y", "z"] as const).map((axis) => ({
          value: box.max[axis] - box.min[axis],
          power: 1,
        }))
      );
    },
  };
}
