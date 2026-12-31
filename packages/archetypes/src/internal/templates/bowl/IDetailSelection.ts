import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { IDetailOptions } from "./IDetailOptions";

/** Drawn high-detail surfaces selected by a template declaration. */
export interface IDetailSelection<Dimension extends string> extends IDetailOptions {
  /** Complete list of visual replacements for high detail. */
  readonly drawings: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[];
}
