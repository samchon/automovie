import type {
  IAutoMoviePlanarPoint,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import type { ITerrainArea } from "./ITerrainArea";

/** The same area in an upright world frame. */
export function placeTerrainArea(
  area: ITerrainArea,
  frame: IAutoMovieTransform,
): ITerrainArea {
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint({
    position: frame.translation,
    rotation: frame.rotation,
  });
  const ring = (
    points: readonly IAutoMoviePlanarPoint[],
  ): IAutoMoviePlanarPoint[] =>
    points.map(({ x, y }: IAutoMoviePlanarPoint): IAutoMoviePlanarPoint => {
      const at: IAutoMovieVector3 = place({ x, y: 0, z: y });
      return { x: at.x, y: at.z };
    });
  return {
    outer: ring(area.outer),
    holes: area.holes.map(ring),
    pieces: area.pieces.map(ring),
  };
}
