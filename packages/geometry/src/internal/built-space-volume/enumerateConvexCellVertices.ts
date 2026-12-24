import type {
  IAutoMovieConvexSpaceCell,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";
import type { IPlane } from "./IPlane";
import { unitPlane } from "./unitPlane";

const add = AutoMovieGeometryVector3.add;
const cross = AutoMovieGeometryVector3.cross;
const dot = AutoMovieGeometryVector3.dot;
const length = AutoMovieGeometryVector3.length;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * Enumerate finite convex-cell corners in world metres.
 *
 * Three unit normals span no corner when their determinant is no larger than
 * their rounding. A corner moves by the rounding of the plane offsets divided by
 * that determinant, which is the slack of its containment and of its
 * coincidence with another corner. Order follows the first defining plane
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
  const slacks: number[] = [];
  for (let i: number = 0; i < planes.length; i++)
    for (let j: number = i + 1; j < planes.length; j++)
      for (let k: number = j + 1; k < planes.length; k++) {
        const a: IPlane = planes[i]!;
        const b: IPlane = planes[j]!;
        const c: IPlane = planes[k]!;
        const bc: IAutoMovieVector3 = cross(b.normal, c.normal);
        const determinant: number = dot(a.normal, bc);
        if (Math.abs(determinant) <= nestedCoordinateRounding(1)) continue;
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
        const slack: number =
          nestedCoordinateRounding(
            Math.max(Math.abs(a.offset), Math.abs(b.offset), Math.abs(c.offset), length(point)),
          ) / Math.abs(determinant);
        if (
          planes.some(
            (plane: IPlane): boolean =>
              dot(plane.normal, point) >
              plane.offset + slack,
          )
        )
          continue;
        if (
          vertices.some(
            (known: IAutoMovieVector3, index: number): boolean =>
              length(subtract(known, point)) <= slack + slacks[index]!,
          )
        )
          continue;
        vertices.push(point);
        slacks.push(slack);
      }
  return vertices;
}
