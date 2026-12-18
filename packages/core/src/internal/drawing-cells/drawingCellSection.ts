import type {
  IAutoMovieDrawingCellSection,
  IAutoMovieDrawingFrame,
  IAutoMovieDrawingPoint,
  IAutoMovieHalfSpacePlane,
} from "@automovie/interface";

import { DRAWING_EPSILON } from "../drawing-projection/DRAWING_EPSILON";
import { clipPlanarPolygonEdge } from "../planar-region/clipPlanarPolygonEdge";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { DRAWING_CELL_BOUND } from "./DRAWING_CELL_BOUND";

export function drawingCellSection(
  frame: IAutoMovieDrawingFrame,
  planes: readonly IAutoMovieHalfSpacePlane[],
): IAutoMovieDrawingCellSection.IResult {
  let polygon: IAutoMovieDrawingPoint[] = [
    {
      x: -DRAWING_CELL_BOUND,
      y: -DRAWING_CELL_BOUND,
    },
    {
      x: DRAWING_CELL_BOUND,
      y: -DRAWING_CELL_BOUND,
    },
    { x: DRAWING_CELL_BOUND, y: DRAWING_CELL_BOUND },
    {
      x: -DRAWING_CELL_BOUND,
      y: DRAWING_CELL_BOUND,
    },
  ];
  for (const plane of planes) {
    const a: number = dotVector3(plane.normal, frame.right);
    const b: number = dotVector3(plane.normal, frame.up);
    const c: number =
      plane.offset - dotVector3(plane.normal, frame.origin);
    if (
      Math.abs(a) <= DRAWING_EPSILON &&
      Math.abs(b) <= DRAWING_EPSILON
    ) {
      // The plane is parallel to the page: it either contains the whole
      // cross-section or removes all of it, and there is no line to clip on.
      if (c < -DRAWING_EPSILON) return { polygon: [], bounded: true };
      continue;
    }
    polygon = clipPlanarPolygonEdge(
      polygon,
      (point: IAutoMovieDrawingPoint): number =>
        c - (a * point.x + b * point.y),
      0,
      crossing,
    );
    if (polygon.length === 0) return { polygon: [], bounded: true };
  }
  const bounded: boolean = polygon.every(
    (point: IAutoMovieDrawingPoint): boolean =>
      Math.abs(point.x) < DRAWING_CELL_BOUND - DRAWING_EPSILON &&
      Math.abs(point.y) < DRAWING_CELL_BOUND - DRAWING_EPSILON,
  );
  return { polygon, bounded };
}

/** A corner on the line is kept itself, so its edge adds no crossing. */
function crossing(
  from: IAutoMovieDrawingPoint,
  to: IAutoMovieDrawingPoint,
  here: number,
  there: number,
): IAutoMovieDrawingPoint | undefined {
  if (here === 0 || there === 0) return undefined;
  const t: number = here / (here - there);
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
  };
}
