import type {
  IAutoMovieModelElement,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";

export interface IModelPiece {
  readonly element: IAutoMovieModelElement;
  /** Thickness of the wall that an extrusion states, which its shape has as rings by now. */
  readonly wall?: number;
  readonly part: IAutoMovieModelPart;
  readonly form: IModelForm;
  readonly frame: IAutoMovieTransform;
  readonly member?: string;
}
