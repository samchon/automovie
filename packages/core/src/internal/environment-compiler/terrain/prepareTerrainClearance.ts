import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { pointInPolygon } from "../../planar-outline/pointInPolygon";
import { prepareBoundary } from "../../planar-polygon-edges/prepareBoundary";

/** Whether a disk on the plan is clear of everything. */
export type TerrainClearance = (
  center: IAutoMoviePlanarPoint,
  radius: number,
) => boolean;

/** Bind convex pieces for the question whether a disk reaches any of them. */
export function prepareTerrainClearance(
  pieces: readonly (readonly IAutoMoviePlanarPoint[])[],
): TerrainClearance {
  const bound: readonly IBoundPiece[] = pieces.map(
    (ring: readonly IAutoMoviePlanarPoint[]): IBoundPiece => {
      const xs: readonly number[] = ring.map(({ x }): number => x);
      const ys: readonly number[] = ring.map(({ y }): number => y);
      return {
        ring,
        boundary: prepareBoundary(ring),
        minX: Math.min(...xs),
        minY: Math.min(...ys),
        maxX: Math.max(...xs),
        maxY: Math.max(...ys),
      };
    },
  );
  return (center: IAutoMoviePlanarPoint, radius: number): boolean => {
    const { x, y } = center;
    return !bound.some(
      ({ ring, boundary, minX, minY, maxX, maxY }: IBoundPiece): boolean =>
        x + radius >= minX &&
        x - radius <= maxX &&
        y + radius >= minY &&
        y - radius <= maxY &&
        (pointInPolygon(center, ring) || boundary(center).distance <= radius),
    );
  };
}

/** A piece with its border and its box. */
interface IBoundPiece {
  readonly ring: readonly IAutoMoviePlanarPoint[];
  readonly boundary: ReturnType<typeof prepareBoundary>;
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}
