import type {
  IAutoMovieModelElement,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import type { IBentPart } from "./IBentPart";
import type { IModelImage } from "./IModelImage";
import type { IModelRecord } from "./IModelRecord";

export interface IModelPlacement {
  readonly image?: IModelImage;
  readonly element: IAutoMovieModelElement;
  /** Thickness of the wall that an extrusion states, which its shape has as rings by now. */
  readonly wall?: number;
  readonly forms: readonly IModelForm[];
  readonly nested?: IModelRecord;
  readonly bend?: IBentPart;
  /** The drawing has a morph target for each other shape of the part. */
  readonly formed?: true;
  frame: IAutoMovieTransform;
}
