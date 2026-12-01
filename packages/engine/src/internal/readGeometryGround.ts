import {
  type IAutoMovieGroundQueryPoint,
  type IAutoMovieReadGeometryGround,
  IAutoMovieWorldDesign,
  type IAutoMovieWorldSurface,
} from "@automovie/interface";
import { AutoMovieEngineWorld } from "../space/AutoMovieEngineWorld";

/*
 * Read the first containing world surface at an XZ point in metres; no surface
 * returns height zero, null surface and walkable=false.
 */
export function readGeometryGround(
  world: Pick<IAutoMovieWorldDesign, "surfaces"> | null,
  point: IAutoMovieGroundQueryPoint,
): IAutoMovieReadGeometryGround.IResult {
  const surface: IAutoMovieWorldSurface | null = AutoMovieEngineWorld.groundSurface(
    world?.surfaces ?? [],
    point,
  );
  return surface === null
    ? { height: 0, surface: null, walkable: false }
    : {
        height: AutoMovieEngineWorld.surfaceHeight(surface, point),
        surface: surface.id,
        walkable: surface.walkable,
      };
}
