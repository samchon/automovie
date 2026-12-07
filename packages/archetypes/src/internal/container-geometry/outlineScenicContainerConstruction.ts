import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { SCENIC_CONTAINER_CONSTRUCTION_OCTAGON } from "./SCENIC_CONTAINER_CONSTRUCTION_OCTAGON";

/**
 * Points on one horizontal polygon at the given height and full diameters.
 */
export function outlineScenicContainerConstruction(width: number, depth: number, y: number): IAutoMovieVector3[] {
  return SCENIC_CONTAINER_CONSTRUCTION_OCTAGON.map(
    ([x, z]: readonly [number, number]): IAutoMovieVector3 =>
      AutoMovieEngineVector3.create((x * width) / 2, y, (z * depth) / 2),
  );
}
