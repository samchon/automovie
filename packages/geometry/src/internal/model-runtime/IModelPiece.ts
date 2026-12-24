import type {
  IAutoMovieModelElement,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";

export interface IModelPiece {
  readonly element: IAutoMovieModelElement;
  readonly part: IAutoMovieModelPart;
  readonly form: IModelForm;
  readonly frame: IAutoMovieTransform;
  readonly member?: string;
}
