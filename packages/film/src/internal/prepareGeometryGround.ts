import { AutoMovieGeometryWorld } from "@automovie/geometry";
import {
  IAutoMovieWorldDesign,
  type IAutoMovieGroundQueryPoint,
  type IAutoMovieReadGeometryGround,
} from "@automovie/interface";


/**
 * Read a world surface at an XZ point in metres; no surface returns height
 * zero, null surface and walkable=false.
 *
 * Where surfaces lie over each other, as a bridge over a road, the first
 * declared one answers. Given the height of something that stands there, the
 * surface nearest to that height answers instead.
 */
export function prepareGeometryGround(
  world: Pick<IAutoMovieWorldDesign, "surfaces"> | null,
): (
  point: IAutoMovieGroundQueryPoint,
  standing?: number,
) => IAutoMovieReadGeometryGround.IResult {
  const surfaces: IAutoMovieWorldDesign["surfaces"] = world?.surfaces ?? [];
  const readers: IGeometryGroundSurface[] = surfaces.map((surface) => ({
    id: surface.id,
    walkable: surface.walkable,
    contains: AutoMovieGeometryWorld.prepareGroundSurface([surface]),
    height: AutoMovieGeometryWorld.prepareSurfaceHeight(surface),
  }));
  return (
    point: IAutoMovieGroundQueryPoint,
    standing?: number,
  ): IAutoMovieReadGeometryGround.IResult => {
    let found: IAutoMovieReadGeometryGround.IResult | null = null;
    for (const { id, walkable, contains, height } of readers) {
      if (contains(point) === null) continue;
      const candidate: IAutoMovieReadGeometryGround.IResult = {
        height: height(point),
        surface: id,
        walkable,
      };
      if (standing === undefined) return candidate;
      if (
        found === null ||
        Math.abs(candidate.height - standing) < Math.abs(found.height - standing)
      )
        found = candidate;
    }
    return found ?? { height: 0, surface: null, walkable: false };
  };
}

interface IGeometryGroundSurface {
  id: string;
  walkable: boolean;
  contains: (point: IAutoMovieGroundQueryPoint) => IAutoMovieWorldDesign["surfaces"][number] | null;
  height: (point: IAutoMovieGroundQueryPoint) => number;
}
