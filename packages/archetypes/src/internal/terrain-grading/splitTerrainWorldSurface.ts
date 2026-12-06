import { AutoMovieEngineSpace } from "@automovie/engine";
import type {
  IAutoMovieVector3,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import type { ITerrainSurface } from "./ITerrainSurface";

/**
 * Split only holed footprints because compact world surfaces carry one outer
 * ring each.
 *
 * @param surface A placed surface with its height rule.
 * @param walkable Whether actors may walk on it.
 * @returns The surface itself without holes, else its convex pieces, the first
 *   keeping the surface's id.
 */
export function splitTerrainWorldSurface(
  surface: ITerrainSurface,
  walkable: boolean,
): IAutoMovieWorldSurface[] {
  const polygons: IAutoMovieVector3[][] =
    (surface.holes?.length ?? 0) === 0
      ? [surface.polygon]
      : AutoMovieEngineSpace.footprintConvexPieces(
          AutoMovieEngineSpace.surfaceFootprint(surface),
        );
  return polygons.map(
    (polygon: IAutoMovieVector3[], index: number): IAutoMovieWorldSurface => ({
      id: index === 0 ? surface.id : `${surface.id}/piece/${index}`,
      polygon: polygon.map(
        ({ x, z }: IAutoMovieVector3): { x: number; z: number } => ({ x, z }),
      ),
      height: surface.height,
      walkable,
    }),
  );
}
