import type {
  IAutoMovieModelElement,
  IAutoMovieSweepSurface,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import type { IBentPart } from "./IBentPart";
import type { IModelRecord } from "./IModelRecord";

export interface IModelPlacement {
  readonly element: IAutoMovieModelElement;
  readonly forms: readonly IModelForm[];
  readonly nested?: IModelRecord;
  readonly bend?: IBentPart;
  /** The drawing has a morph target for each other shape of the part. */
  readonly formed?: true;
  /** Exists during placement only. Compiled records contain no surface closures. */
  surface?: IAutoMovieSweepSurface;
  frame: IAutoMovieTransform;
}
