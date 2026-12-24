import { type IAutoMovieVector3 } from "@automovie/interface";

import {
  addMotionKeyFractions,
  compareMotionKeyFractions,
  scaleMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { type ICorner } from "./ICorner";
import { type INeighbor } from "./INeighbor";
import { type IPlane } from "./IPlane";
import { type IPoint } from "./IPoint";
import { type Scalar } from "./Scalar";
import { cellReach } from "./cellReach";
import { clipVertices } from "./clipVertices";
import { dot } from "./dot";
import { roundedCorners } from "./roundedCorners";
import { subtract } from "./subtract";

export function clipCell(
  hull: readonly IPlane[],
  corners: readonly ICorner[],
  sites: readonly IPoint[],
  site: number,
  seed: IPoint,
): IAutoMovieVector3[] {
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
  let vertices: readonly ICorner[] = corners;
  let reach: Scalar = cellReach(vertices, seed);
  for (const neighbor of neighbors) {
    if (compareMotionKeyFractions(neighbor.squared, reach) >= 0) break;
    const plane: IPlane = neighbor.plane;
    vertices = clipVertices(planes, vertices, plane);
    const present: ReadonlySet<IPlane> = new Set(
      vertices.flatMap((corner: ICorner): IPlane[] => corner.planes),
    );
    planes = [...planes, plane].filter((boundary: IPlane): boolean =>
      present.has(boundary),
    );
    reach = cellReach(vertices, seed);
  }
  return roundedCorners(
    vertices.map((corner: ICorner): IPoint => corner.point),
  );
}
