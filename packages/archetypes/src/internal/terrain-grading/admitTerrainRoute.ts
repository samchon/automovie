import { AutoMovieEngineSpace } from "@automovie/engine";
import type {
  AutoMovieRingPlacement,
  IAutoMovieFootprint,
  IAutoMovieFootprintRing,
  IAutoMovieHeightRule,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITerrainGradePath } from "./ITerrainGradePath";
import { fitTerrainRouteStrip } from "./fitTerrainRouteStrip";
import { measureTerrainRouteGrade } from "./measureTerrainRouteGrade";
import { prepareTerrainRimDistance } from "./prepareTerrainRimDistance";

/**
 * Check a named route against the accepted support surface.
 *
 * @param path Resolved world-metre waypoints, fixed heights and optional slope
 *   limit.
 * @param footprint Closed rectangular parcel with its excluded hole rings.
 * @param rule World height authority retained for staging and rendering.
 * @throws {Error} If the prescribed width misses support, a waypoint misses its
 *   fixed height or the slope is infeasible.
 */
export function admitTerrainRoute(
  path: ITerrainGradePath,
  footprint: IAutoMovieFootprint,
  rule: IAutoMovieHeightRule,
): void {
  const obstructions: IAutoMovieVector3[][] = footprint.holes.flatMap(
    (outer: IAutoMovieFootprintRing): IAutoMovieVector3[][] =>
      AutoMovieEngineSpace.footprintConvexPieces({ outer, holes: [] }),
  );
  const contains: (x: number, z: number) => boolean =
    AutoMovieEngineSpace.prepareFootprintContains(footprint);
  const height: (x: number, z: number) => number =
    AutoMovieEngineSpace.prepareSurfaceHeightAt({ height: rule });
  const outerRim: (point: IAutoMovieVector3) => number =
    prepareTerrainRimDistance(footprint.outer);
  const holeRims: ((point: IAutoMovieVector3) => number)[] =
    footprint.holes.map(prepareTerrainRimDistance);
  const outerPlacement: (x: number, z: number) => AutoMovieRingPlacement =
    AutoMovieEngineSpace.prepareFootprintRingPlacement(footprint.outer);
  for (const [index, point] of path.points.entries()) {
    if (!contains(point.x, point.z))
      throw new Error(
        `Terrain path "${path.id}" waypoint ${index} is outside parcel land.`,
      );
    const value: number = height(point.x, point.z);
    if (
      path.fixed[index] &&
      Math.abs(value - point.y) >
        8 * Number.EPSILON * Math.max(1, Math.abs(point.y))
    )
      throw new Error(
        `Terrain path "${path.id}" waypoint ${index} needs height ${point.y} m but its shared ground is ${value} m.`,
      );
    if (index > 0 && index + 1 < path.points.length) {
      if (
        outerRim(point) < path.radius ||
        holeRims.some(
          (rim: (point: IAutoMovieVector3) => number): boolean =>
            rim(point) < path.radius,
        )
      )
        throw new Error(
          `Terrain path "${path.id}" turn ${index} cannot fit its ${path.radius * 2} m width on parcel land.`,
        );
    }
  }
  for (const [index, segment] of path.segments.entries()) {
    if (
      !fitTerrainRouteStrip(segment, path.radius, outerPlacement, obstructions)
    )
      throw new Error(
        `Terrain path "${path.id}" segment ${index} cannot fit its ${path.radius * 2} m width on parcel land.`,
      );
    if (path.maxSlope !== undefined) {
      const grade: number = measureTerrainRouteGrade(segment, rule, height);
      if (grade - path.maxSlope > 32 * Number.EPSILON * Math.max(1, grade))
        throw new Error(
          `Terrain path "${path.id}" segment ${index} grades to ${grade}, above its limit ${path.maxSlope}.`,
        );
    }
  }
}
