import type {
  IAutoMovieBuiltElement,
  IAutoMovieDrawingDesignIndex,
  IAutoMovieDrawingTriangle,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { transformDrawingTriangles } from "./transformDrawingTriangles";

export function drawingElementTriangles(
  design: IAutoMovieDrawingDesignIndex,
  element: IAutoMovieBuiltElement,
  model: IAutoMovieModel,
  parts: readonly IAutoMovieModelPart[] = model.parts,
): IAutoMovieDrawingTriangle[] {
  return transformDrawingTriangles(
    design.matrices[
      design.elements.findIndex(
        (candidate: IAutoMovieBuiltElement): boolean =>
          candidate.id === element.id,
      )
    ]!,
    parts.flatMap(
      (part: IAutoMovieModelPart): readonly IAutoMovieDrawingTriangle[] =>
        design.partTriangles(model, part),
    ),
  );
}
