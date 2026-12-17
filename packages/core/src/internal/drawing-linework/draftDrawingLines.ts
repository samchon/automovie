import type {
  IAutoMovieDraftDrawingLines,
  IAutoMovieDrawingLine,
  IAutoMovieModel,
} from "@automovie/interface";

import { modelOf } from "../drawing-design/modelOf";
import { DRAWING_EPSILON } from "../drawing-projection/DRAWING_EPSILON";
import { drawingRange } from "../drawing-projection/drawingRange";
import type { IDraftDrawingLinesDistance } from "./IDraftDrawingLinesDistance";
import type { IDrawable } from "./IDrawable";
import { boundaryDrawable } from "./boundaryDrawable";
import { compareLines } from "./compareLines";
import { cornerDistances } from "./cornerDistances";
import { draftEdge } from "./draftEdge";
import { draftSilhouette } from "./draftSilhouette";
import { drawingCutEdges } from "./drawingCutEdges";
import { elementDrawable } from "./elementDrawable";

export function draftDrawingLines(
  props: IAutoMovieDraftDrawingLines.IProps,
): IAutoMovieDraftDrawingLines.IResult {
  const { environment, view, frame, design, cut, drawn } = props;
  const drawables: IDrawable[] = [];
  let unresolvedModels: number = 0;
  for (const element of environment.elements) {
    if (!drawn(element.kind, element.space)) continue;
    if (element.model === null) continue;
    const model: IAutoMovieModel | undefined = modelOf(design, element.model);
    if (model === undefined) {
      ++unresolvedModels;
      continue;
    }
    drawables.push(elementDrawable(design, element, model));
  }
  for (const boundary of environment.boundaries) {
    if (boundary.face === undefined || boundary.elements.length !== 0) continue;
    if (
      !boundary.spaces.some((candidate: string): boolean =>
        drawn(boundary.kind, candidate),
      )
    )
      continue;
    drawables.push(boundaryDrawable(boundary));
  }

  const drafted: IAutoMovieDrawingLine[] = [];
  for (const drawable of drawables) {
    if (drawable.triangles.length === 0) continue;
    const distance: IDraftDrawingLinesDistance = drawingRange(
      cornerDistances(frame, drawable.triangles),
    );
    if (cut && distance.min > DRAWING_EPSILON) {
      if (view.overhead === null || distance.min > view.overhead) continue;
      draftSilhouette(drafted, drawable, "overhead", frame, cut);
      continue;
    }
    if (view.depth !== null && distance.max < -view.depth) {
      draftSilhouette(drafted, drawable, "hidden", frame, cut);
      continue;
    }
    if (cut)
      for (const edge of drawingCutEdges(frame, drawable.triangles))
        draftEdge(drafted, drawable, "cut", frame, edge);
    draftSilhouette(drafted, drawable, "projected", frame, cut);
  }

  // Two edges of one solid can project onto one page stroke, such as the near
  // and far rings of a wall seen face-on, and a drawing draws each stroke once.
  // The canonical order compares every field of a stroke's identity, so the
  // stable sort lays alike strokes side by side in drafting order, and the
  // last one drafted stands for them.
  const lines: IAutoMovieDrawingLine[] = [];
  for (const line of drafted.sort(compareLines))
    if (
      lines.length !== 0 &&
      compareLines(lines[lines.length - 1]!, line) === 0
    )
      lines[lines.length - 1] = line;
    else lines.push(line);
  return {
    lines,
    unresolvedModels,
  };
}
