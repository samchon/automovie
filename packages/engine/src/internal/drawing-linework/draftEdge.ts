import type {
  AutoMovieDrawingRole,
  IAutoMovieDrawingEdge,
  IAutoMovieDrawingFrame,
  IAutoMovieDrawingLine,
  IAutoMovieDrawingPoint,
} from "@automovie/interface";

import { projectDrawingPoint } from "../drawing-projection/projectDrawingPoint";
import { roundDrawingPoint } from "../drawing-rounding/roundDrawingPoint";
import type { IDrawable } from "./IDrawable";
import { compareDrawingPoints } from "./compareDrawingPoints";

/*
 * Project, round and orient one edge, dropping it when it has no length.
 */
export function draftEdge(
  lines: IAutoMovieDrawingLine[],
  drawable: IDrawable,
  role: AutoMovieDrawingRole,
  frame: IAutoMovieDrawingFrame,
  edge: IAutoMovieDrawingEdge,
): void {
  const from: IAutoMovieDrawingPoint = roundDrawingPoint(
    projectDrawingPoint(frame, edge.from),
  );
  const to: IAutoMovieDrawingPoint = roundDrawingPoint(
    projectDrawingPoint(frame, edge.to),
  );
  if (from.x === to.x && from.y === to.y) return;
  const forward: boolean = compareDrawingPoints(from, to) <= 0;
  lines.push({
    owner: drawable.id,
    space: drawable.space,
    layer: drawable.kind,
    role,
    from: forward ? from : to,
    to: forward ? to : from,
  });
}
