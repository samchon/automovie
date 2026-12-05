import {
  IAutoMovieWorldDesign,
  type IAutoMovieGroundQueryPoint,
  type IAutoMovieReadGeometryGround,
} from "@automovie/interface";

import { AutoMovieEngineWorld } from "../space/AutoMovieEngineWorld";

/**
 * Read the first containing world surface at an XZ point in metres; no surface
 * returns height zero, null surface and walkable=false.
 */
export function prepareGeometryGround(
  world: Pick<IAutoMovieWorldDesign, "surfaces"> | null,
): (point: IAutoMovieGroundQueryPoint) => IAutoMovieReadGeometryGround.IResult {
  const surfaces: IAutoMovieWorldDesign["surfaces"] = world?.surfaces ?? [];
  const indexOfSurface: (point: IAutoMovieGroundQueryPoint) => number =
    AutoMovieEngineWorld.prepareGroundSurfaceIndex(surfaces);
  const readers: IGeometryGroundSurface[] = surfaces.map((surface) => ({
    id: surface.id,
    walkable: surface.walkable,
    height: AutoMovieEngineWorld.prepareSurfaceHeight(surface),
  }));
  return (point: IAutoMovieGroundQueryPoint): IAutoMovieReadGeometryGround.IResult => {
    const surface: IGeometryGroundSurface | undefined = readers[indexOfSurface(
      point,
    )];
    return surface === undefined
      ? { height: 0, surface: null, walkable: false }
      : {
          height: surface.height(point),
          surface: surface.id,
          walkable: surface.walkable,
        };
  };
}

interface IGeometryGroundSurface {
  id: string;
  walkable: boolean;
  height: (point: IAutoMovieGroundQueryPoint) => number;
}
