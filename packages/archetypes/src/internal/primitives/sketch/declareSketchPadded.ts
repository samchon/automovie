import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";

/** A padded block with stated ends, edges, corners and crown. */
export function declareSketchPadded<D extends string = never>(
  block: AutoMovieArchetypeSketch.IPadded<D>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IPadded, D> {
  return { type: "padded", ...block };
}
