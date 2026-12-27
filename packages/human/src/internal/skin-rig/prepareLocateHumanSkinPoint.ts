import {
  AutoMovieGeometryMeshInspectionOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanMaterialCoordinate,
  IAutoMovieHumanSkinPoint,
} from "@automovie/interface";

/**
 * Locate material coordinates on the skin. The chart is prepared on the first
 * query, for rendering and posing alone need none.
 *
 * Each surface owner lays its vertices out by station and phase, and phase is
 * an angle.
 *
 * @param mesh The skin's flat `[owner, station, phase]` per vertex, its
 *   owners' names by index and its triangles.
 * @returns The point a coordinate locates; it throws for an owner with no
 *   triangle.
 */
export function prepareLocateHumanSkinPoint(mesh: {
  coordinates: ArrayLike<number>;
  owners: readonly string[];
  indices: ArrayLike<number>;
}): (coord: IAutoMovieHumanMaterialCoordinate) => IAutoMovieHumanSkinPoint {
  let regions: Map<string, number> | undefined;
  let locate:
    | ReturnType<typeof AutoMovieGeometryMeshInspectionOperations.prepareLocateChartPoint>
    | undefined;
  return (
    { owner, station, phase }: IAutoMovieHumanMaterialCoordinate,
  ): IAutoMovieHumanSkinPoint => {
    // Snapshot the names with the chart. Preserve the first occurrence
    // for repeated names and let Geometry wrap both rows and requests.
    if (!regions) {
      regions = new Map();
      mesh.owners.forEach((name, index) => {
        if (!regions!.has(name)) regions!.set(name, index);
      });
    }
    const region = regions.get(owner);
    if (region === undefined)
      throw new Error(`IAutoMovieHumanPreparedSkin.locate: no triangle of surface owner "${owner}"`);
    locate ??= AutoMovieGeometryMeshInspectionOperations.prepareLocateChartPoint(
      mesh,
      2 * Math.PI,
    );
    const point: IAutoMovieHumanSkinPoint | null = locate(
      region,
      station,
      phase,
    );
    if (point === null)
      throw new Error(
        `IAutoMovieHumanPreparedSkin.locate: no triangle of surface owner "${owner}"`,
      );
    return point;
  };
}
