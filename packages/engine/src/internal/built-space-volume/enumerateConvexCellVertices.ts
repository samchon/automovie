import type {
  IAutoMovieConvexSpaceCell,
  IAutoMovieVector3,
} from "@automovie/interface";
import { OBSERVATION_EPSILON } from "../built-space-observation/OBSERVATION_EPSILON";
import { add } from "../vectors/vector3/add";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import type { IPlane } from "./IPlane";
import { unitPlane } from "./unitPlane";

/**
 * Enumerate finite convex-cell corners in world metres.
 *
 * Use the common observation tolerance for degenerate planes, coincident
 * intersections and containment. Order follows the first defining plane
 * triple.
 */
export function enumerateConvexCellVertices(
  cell: IAutoMovieConvexSpaceCell,
): IAutoMovieVector3[] {
  const planes: IPlane[] = [];
  for (const plane of cell.planes) {
    const unit: IPlane | null = unitPlane(plane);
    if (unit !== null) planes.push(unit);
  }
  const vertices: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < planes.length; i++)
    for (let j: number = i + 1; j < planes.length; j++)
      for (let k: number = j + 1; k < planes.length; k++) {
        const a: IPlane = planes[i]!;
        const b: IPlane = planes[j]!;
        const c: IPlane = planes[k]!;
        const bc: IAutoMovieVector3 = cross(
          b.normal,
          c.normal,
        );
        const determinant: number = dot(a.normal, bc);
        if (Math.abs(determinant) <= OBSERVATION_EPSILON) continue;
        const point: IAutoMovieVector3 = scale(
          add(
            add(
              scale(bc, a.offset),
              scale(
                cross(c.normal, a.normal),
                b.offset,
              ),
            ),
            scale(
              cross(a.normal, b.normal),
              c.offset,
            ),
          ),
          1 / determinant,
        );
        if (
          planes.some(
            (plane: IPlane): boolean =>
              dot(plane.normal, point) >
              plane.offset + OBSERVATION_EPSILON,
          )
        )
          continue;
        if (
          vertices.some(
            (known: IAutoMovieVector3): boolean =>
              length(subtract(known, point)) <=
              OBSERVATION_EPSILON,
          )
        )
          continue;
        vertices.push(point);
      }
  return vertices;
}
