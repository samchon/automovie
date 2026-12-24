import { AutoMovieGeometryWorld } from "@automovie/geometry";
import type {
  IAutoMovieGeometryResultGround,
  IAutoMovieGroundQueryPoint,
  IAutoMovieWorldDesign,
} from "@automovie/interface";

/** Bind the surfaces of a world and list those at an XZ point in metres, in the order of their declaration. */
export function listGeometryGround(
  world: Pick<IAutoMovieWorldDesign, "surfaces"> | null,
): (
  point: IAutoMovieGroundQueryPoint,
) => IAutoMovieGeometryResultGround.ISurface[] {
  const readers = (world?.surfaces ?? []).map((surface) => ({
    id: surface.id,
    walkable: surface.walkable,
    contains: AutoMovieGeometryWorld.prepareGroundSurface([surface]),
    height: AutoMovieGeometryWorld.prepareSurfaceHeight(surface),
  }));
  return (point) =>
    readers.flatMap(({ id, walkable, contains, height }) =>
      contains(point) === null
        ? []
        : [{ surface: id, height: height(point), walkable }],
    );
}
