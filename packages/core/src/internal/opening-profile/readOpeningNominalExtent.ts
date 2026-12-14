import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltOpening,
  IAutoMovieDrawingDesignIndex,
  IAutoMovieDrawingTriangle,
  IAutoMovieModel,
  IAutoMovieOpeningNominalExtent,
  IAutoMovieVector3,
} from "@automovie/interface";

import { modelOf } from "../drawing-design/modelOf";
import { drawingElementTriangles } from "../drawing-triangles/drawingElementTriangles";
import { openingExtent } from "./openingExtent";
import { openingFillExtent } from "./openingFillExtent";

/* Read the fill only when no authored profile answers the extent. */
export function readOpeningNominalExtent(
  design: IAutoMovieDrawingDesignIndex,
  opening: IAutoMovieBuiltOpening,
  readFill: () => IAutoMovieBuiltElement | undefined,
): IAutoMovieOpeningNominalExtent.IResult {
  if (opening.profile !== undefined)
    return {
      basis: "profile",
      ...openingExtent(opening.profile),
    };
  const element: IAutoMovieBuiltElement | undefined = readFill();
  const model: IAutoMovieModel | undefined =
    element === undefined || element.model === null
      ? undefined
      : modelOf(design, element.model);
  if (element === undefined || model === undefined) return null;
  const corners: IAutoMovieVector3[] = drawingElementTriangles(
    design,
    element,
    model,
  ).flatMap((triangle: IAutoMovieDrawingTriangle): IAutoMovieVector3[] => [
    triangle.a,
    triangle.b,
    triangle.c,
  ]);
  if (corners.length === 0) return null;
  return {
    basis: "fill",
    ...openingFillExtent(corners),
  };
}
