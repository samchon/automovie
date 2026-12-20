import type {
  IAutoMovieModelElement, IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import type { IModelRecord } from "./IModelRecord";

export interface IModelPlacement {
  readonly element: IAutoMovieModelElement;
  readonly forms: readonly IModelForm[];
  readonly nested?: IModelRecord;
  frame: IAutoMovieTransform;
}
