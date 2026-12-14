import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieDrawingDesignIndex,
  IAutoMovieDrawingTriangle,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { environmentWorldMatrices } from "../built-operation/environmentWorldMatrices";
import { drawingPartTriangles } from "../drawing-triangles/drawingPartTriangles";
import type { ReadDrawingTriangles } from "./ReadDrawingTriangles";

export function indexDrawingDesign(
  environment: IAutoMovieBuiltEnvironment,
  includes: (model: IAutoMovieModel, part: IAutoMovieModelPart) => boolean = () => true,
): IAutoMovieDrawingDesignIndex {
  const matrices: number[][] = environmentWorldMatrices(environment);
  const tessellated = new Map<IAutoMovieModel, Map<IAutoMovieModelPart, ReadDrawingTriangles>>();
  for (const model of environment.models) {
    const parts = new Map<IAutoMovieModelPart, ReadDrawingTriangles>();
    for (const part of model.parts) {
      if (!includes(model, part) || parts.has(part)) continue;
      try {
        const triangles = drawingPartTriangles(model, part);
        parts.set(part, () => triangles);
      } catch (error) {
        parts.set(part, (): never => {
          throw error;
        });
      }
    }
    if (parts.size > 0) tessellated.set(model, parts);
  }
  return {
    elements: environment.elements,
    models: environment.models,
    boundaries: environment.boundaries,
    matrices,
    partTriangles: (
      model: IAutoMovieModel,
      part: IAutoMovieModelPart,
    ): readonly IAutoMovieDrawingTriangle[] => {
      const read = tessellated.get(model)?.get(part);
      return read === undefined ? drawingPartTriangles(model, part) : read();
    },
  };
}
