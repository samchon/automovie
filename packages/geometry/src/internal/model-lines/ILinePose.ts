import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMovieModelSpanSample,
} from "@automovie/interface";

import type { IResolvedLine } from "./IResolvedLine";

export interface ILinePose {
  /** Materialize only the selected carrier, drawing, or working site. */
  readonly part?: (index: number) => IAutoMovieModelPart;
  readonly site?: (index: number) => IAutoMovieModelPlace;
  /** Requested line checks for a drawing or grip. With no selection, all in source order. */
  readonly warnings?: (
    id?: string,
    site?: boolean,
  ) => NonNullable<IResolvedLine["warnings"]>;
  readonly parts: IAutoMovieModelPart[];
  readonly affordances: IAutoMovieModelPlace[];
  span(line: IAutoMovieCompiledModel.ILine): IAutoMovieModelSpanSample.ILine;
}
