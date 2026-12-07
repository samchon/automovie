import { AutoMovieEngineBeat, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieConvexSpaceCell,
  IAutoMovieHalfSpacePlane,
  IAutoMovieProfilePoint,
  IAutoMovieRegionTriangulation,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Convert a positive region triangulation into convex world-space prisms with
 * exact plan coverage.
 */
export function buildingPrismCells(
  region: IAutoMovieRegionTriangulation,
  root: IAutoMovieTransform,
  bottom: number,
  height: number,
): IAutoMovieConvexSpaceCell[] {
  const points: IAutoMovieVector3[] = region.points.map(
    (point: IAutoMovieProfilePoint): IAutoMovieVector3 =>
      AutoMovieEngineBeat.placeTransformedPoint(
        root,
        AutoMovieEngineVector3.create(point.x, bottom, point.y),
      ),
  );
  const y: number = root.translation.y + bottom;
  const cells: IAutoMovieConvexSpaceCell[] = [];
  for (let index: number = 0; index < region.triangles.length; index += 3) {
    const planes: IAutoMovieHalfSpacePlane[] = [
      { normal: AutoMovieEngineVector3.create(0, -1, 0), offset: -y },
      { normal: AutoMovieEngineVector3.create(0, 1, 0), offset: y + height },
    ];
    for (let edge: number = 0; edge < 3; ++edge) {
      const a: IAutoMovieVector3 = points[region.triangles[index + edge]!]!;
      const b: IAutoMovieVector3 =
        points[region.triangles[index + ((edge + 1) % 3)]!]!;
      const direction: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        b,
        a,
      );
      const length: number = Math.hypot(direction.x, direction.z);
      const normal: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        direction.z / length,
        0,
        -direction.x / length,
      );
      planes.push({ normal, offset: AutoMovieEngineVector3.dot(normal, a) });
    }
    cells.push({ id: String(index / 3), planes });
  }
  return cells;
}
