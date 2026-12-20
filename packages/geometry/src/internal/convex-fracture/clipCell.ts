import { type IAutoMovieGeometryError, type IAutoMovieResult, type IAutoMovieVector3 } from "@automovie/interface";
import { addMotionKeyFractions, compareMotionKeyFractions, scaleMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { type Scalar } from "./Scalar";
import { type IPoint } from "./IPoint";
import { type IPlane } from "./IPlane";
import { type INeighbor } from "./INeighbor";
import { clipVertices } from "./clipVertices";
import { cellReach } from "./cellReach";
import { side } from "./side";
import { dot } from "./dot";
import { subtract } from "./subtract";
import { exactPoint } from "./exactPoint";
import { roundedPoint } from "./roundedPoint";

export function clipCell(
  hull: readonly IPlane[],
  corners: IPoint[],
  sites: readonly IPoint[],
  site: number,
  seed: IPoint,
): IAutoMovieResult<IAutoMovieVector3[], IAutoMovieGeometryError, null> {
  const neighbors: INeighbor[] = [];
  for (const [index, other] of sites.entries()) {
    if (index === site) continue;
    const normal: IPoint = subtract(other, seed);
    const squared: Scalar = dot(normal, normal);
    neighbors.push({
      index,
      plane: {
        normal,
        offset: addMotionKeyFractions(
          dot(normal, seed),
          scaleMotionKeyFraction(squared, 1n, 2n),
        ),
      },
      squared,
    });
  }
  neighbors.sort(
    (a: INeighbor, b: INeighbor): number =>
      compareMotionKeyFractions(a.squared, b.squared) || a.index - b.index,
  );
  let planes: IPlane[] = hull.slice();
  let vertices: IPoint[] = corners;
  let reach: Scalar = cellReach(vertices, seed);
  for (const neighbor of neighbors) {
    if (compareMotionKeyFractions(neighbor.squared, reach) >= 0) break;
    const plane: IPlane = neighbor.plane;
    const outside: number = vertices.findIndex(
      (point: IPoint): boolean => side(plane, point) > 0,
    );
    if (outside < 0) continue;
    vertices = clipVertices(planes, vertices, plane, outside);
    planes.push(plane);
    planes = planes.filter((boundary: IPlane): boolean =>
      vertices.some((point: IPoint): boolean => side(boundary, point) === 0),
    );
    reach = cellReach(vertices, seed);
  }
  const roundedVertices: IAutoMovieVector3[] = [];
  for (const point of vertices) {
    const rounded: IAutoMovieVector3 = roundedPoint(point);
    const represented: IPoint = exactPoint(rounded);
    if (
      hull.some((plane: IPlane): boolean => side(plane, represented) > 0) ||
      neighbors.some(
        ({ plane }: INeighbor): boolean => side(plane, represented) > 0,
      )
    )
      return refuseGeometry("mesh", "Convex fracture rounding moves a corner outside its cell.", {
        path: `$input.sites[${site}]`,
        value: rounded,
      });
    roundedVertices.push(rounded);
  }
  return { success: true, value: roundedVertices };
}
