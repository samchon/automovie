import type { IAutoMovieWorldSurface } from "@automovie/interface";

import { prepareWorldGround } from "../world-surface-height/prepareWorldGround";
import { shareWorldSurfaceData } from "../world-surface-height/shareWorldSurfaceData";

/** Bind each ordered ground subset once within one compiled inventory. */
export function sharePopulationGround(): (
  surfaces: readonly IAutoMovieWorldSurface[],
) => ReturnType<typeof prepareWorldGround> {
  interface ISubset {
    next?: Map<IAutoMovieWorldSurface, ISubset>;
    reader?: ReturnType<typeof prepareWorldGround>;
  }
  const prepare = shareWorldSurfaceData();
  const root: ISubset = {};
  return (surfaces) => {
    // A different order can change the winner of an equal-height tie.
    let subset: ISubset = root;
    for (const surface of surfaces) {
      subset.next ??= new Map();
      const next: Map<IAutoMovieWorldSurface, ISubset> = subset.next;
      let child: ISubset | undefined = next.get(surface);
      if (child === undefined) next.set(surface, (child = {}));
      subset = child;
    }
    return (subset.reader ??= prepareWorldGround(surfaces, prepare));
  };
}
