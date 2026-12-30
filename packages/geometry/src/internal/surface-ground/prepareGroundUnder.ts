import type { IAutoMovieGroundQueryPoint } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { IPlanEntry } from "../space-footprint/IPlanEntry";
import { preparePlanSearch } from "../space-footprint/preparePlanSearch";
import type { IGroundRule } from "./IGroundRule";

type GroundProbe = ReturnType<NonNullable<IGroundRule["probe"]>>;

/**
 * Prepare the ground under a point of a list of surfaces: the topmost one at or below the
 * height from which the point asks, and the first of several at one height.
 */
export function prepareGroundUnder(
  surfaces: readonly {
    readonly bounds: IPlanEntry;
    readonly contains: (point: IAutoMovieGroundQueryPoint) => boolean;
    readonly height: IGroundRule["height"];
    readonly probe?: IGroundRule["probe"];
  }[],
  world: boolean = false,
): (
  point: IAutoMovieGroundQueryPoint,
  withNormal?: boolean,
) => { readonly index: number; readonly height: number; readonly normal?: GroundProbe["normal"] } | null {
  if (surfaces.length === 0) return () => null;
  const search = preparePlanSearch(surfaces.map(({ bounds }) => bounds), world);
  return (point, withNormal = false) => {
    const { x, z, below } = point;
    let winner: number = -1;
    let highest: number = -Infinity;
    let normal: GroundProbe["normal"] | undefined;
    search(x, z, (index: number): boolean => {
      const surface = surfaces[index]!;
      if (!surface.contains(point)) return false;
      const hit: GroundProbe | undefined = withNormal ? surface.probe?.(x, z) : undefined;
      const height: number = hit?.height ?? surface.height(x, z);
      if (height < highest || (height === highest && index > winner)) return false;
      // What stands on a surface may state its height with another rounding.
      if (
        below !== undefined &&
        height > below + weldDistance(Math.max(Math.abs(x), Math.abs(height), Math.abs(z)))
      )
        return false;
      winner = index;
      highest = height;
      normal = hit?.normal;
      return false;
    });
    if (winner < 0) return null;
    return normal === undefined
      ? { index: winner, height: highest }
      : { index: winner, height: highest, normal };
  };
}
