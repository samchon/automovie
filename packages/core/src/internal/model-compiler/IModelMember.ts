import type {
  IAutoMovieModelElement,
  IAutoMovieModelLine,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IModelForm } from "./IModelForm";

/** A declared part or line while its model is compiled. */
export interface IModelMember {
  /** The declared id. */
  readonly id: string;

  /** The declared part, or `null` for a line. */
  readonly element: IAutoMovieModelElement | null;

  /** The declared line, or `null` for a part. */
  readonly line: IAutoMovieModelLine | null;

  /** Its shape, once computed. */
  form: IModelForm | null;

  /** Its frame in the model, once placed. */
  frame: IAutoMovieRigidTransform | null;
}
