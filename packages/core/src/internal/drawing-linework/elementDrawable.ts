import type {
  IAutoMovieBuiltElement,
  IAutoMovieDrawingDesignIndex,
  IAutoMovieModel,
} from "@automovie/interface";

import { drawingElementTriangles } from "../drawing-triangles/drawingElementTriangles";
import type { IDrawable } from "./IDrawable";

/*
 * An element placed in the world, carrying its own kind and space.
 */
export function elementDrawable(
  design: IAutoMovieDrawingDesignIndex,
  element: IAutoMovieBuiltElement,
  model: IAutoMovieModel,
): IDrawable {
  return {
    id: element.id,
    kind: element.kind,
    space: element.space,
    triangles: drawingElementTriangles(design, element, model),
  };
}
