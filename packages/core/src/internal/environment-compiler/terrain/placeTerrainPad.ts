import type {
  IAutoMovieEnvironmentPad,
  IAutoMoviePlanarPoint,
  IAutoMovieTransform,
} from "@automovie/interface";

import { measurePlanarArea } from "../../planar-area/measurePlanarArea";
import { outlineCentroid } from "../../planar-outline/outlineCentroid";
import { of } from "../../rigid-transforms/transform/of";
import type { ITerrainArea } from "./ITerrainArea";
import type { ITerrainPad } from "./ITerrainPad";

/**
 * Make a pad of its parts in the world.
 *
 * @param source What the author states.
 * @param areas Its parts.
 * @param level Its height.
 * @param frame The frame that its area lies in, which turns its anchor.
 */
export function placeTerrainPad(
  source: IAutoMovieEnvironmentPad,
  areas: readonly ITerrainArea[],
  level: number,
  frame: IAutoMovieTransform,
): ITerrainPad {
  let x: number = 0;
  let z: number = 0;
  let total: number = 0;
  for (const { outer } of areas) {
    const size: number = measurePlanarArea(outer);
    const middle: IAutoMoviePlanarPoint = outlineCentroid(outer);
    x += size * middle.x;
    z += size * middle.y;
    total += size;
  }
  return {
    source,
    areas,
    frame: of({ x: x / total, y: level, z: z / total }, frame.rotation),
  };
}
