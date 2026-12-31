import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";

/** A round tube through straight runs and optional tangent bends. */
export function declareSketchTube<D extends string = never>(
  tube: AutoMovieArchetypeSketch.ITube<D>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ITube, D> {
  return { type: "tube", ...tube };
}
