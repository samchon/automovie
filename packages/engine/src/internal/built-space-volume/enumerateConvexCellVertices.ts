import type { IAutoMovieConvexSpaceCell, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { ObservationGeometry } from "../built-space-observation/ObservationGeometry";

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
        const bc: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
          b.normal,
          c.normal,
        );
        const determinant: number = AutoMovieEngineVector3.dot(a.normal, bc);
        if (Math.abs(determinant) <= ObservationGeometry.Epsilon) continue;
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.scale(bc, a.offset),
              AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.cross(c.normal, a.normal),
                b.offset,
              ),
            ),
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.cross(a.normal, b.normal),
              c.offset,
            ),
          ),
          1 / determinant,
        );
        if (
          planes.some(
            (plane: IPlane): boolean =>
              AutoMovieEngineVector3.dot(plane.normal, point) >
              plane.offset + ObservationGeometry.Epsilon,
          )
        )
          continue;
        if (
          vertices.some(
            (known: IAutoMovieVector3): boolean =>
              AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(known, point)) <=
              ObservationGeometry.Epsilon,
          )
        )
          continue;
        vertices.push(point);
      }
  return vertices;
}

/**
 * A half-space `dot(normal, point) <= offset`.
 */
interface IPlane {
  /**
   * Outward normal; unit length once read through unitPlane.
   */
  normal: IAutoMovieVector3;

  /**
   * Offset along the normal, scaled with it.
   */
  offset: number;
}

/**
 * Read a plane as a unit normal and its matching offset, or null if degenerate.
 */
function unitPlane(plane: IPlane): IPlane | null {
  const length: number = AutoMovieEngineVector3.length(plane.normal);
  if (length <= ObservationGeometry.Epsilon) return null;
  return {
    normal: AutoMovieEngineVector3.scale(plane.normal, 1 / length),
    offset: plane.offset / length,
  };
}
