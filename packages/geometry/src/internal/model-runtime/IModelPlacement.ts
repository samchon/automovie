import type {
  IAutoMovieModelElement,
  IAutoMovieSweepSurface,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import type { IModelRecord } from "./IModelRecord";
import type { bendModel } from "./bendModel";

export interface IModelPlacement {
  readonly element: IAutoMovieModelElement;
  readonly forms: readonly IModelForm[];
  readonly nested?: IModelRecord;
  readonly bend?: ReturnType<typeof bendModel>;
  /** Exists during placement only. Compiled records contain no surface closures. */
  surface?: IAutoMovieSweepSurface;
  frame: IAutoMovieTransform;
}
