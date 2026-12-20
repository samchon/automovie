import type {
  IAutoMovieModelElement, IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";

export interface IModelPlacement {
  readonly element: IAutoMovieModelElement;
  readonly forms: readonly IModelForm[];
  frame: IAutoMovieTransform;
}
