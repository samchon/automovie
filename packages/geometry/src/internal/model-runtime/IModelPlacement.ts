import type {
  IAutoMovieModelElement,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import type { IBentPart } from "./IBentPart";
import type { IModelImage } from "./IModelImage";
import type { IModelPartBinding } from "./IModelPartBinding";
import type { IModelRecord } from "./IModelRecord";

export interface IModelPlacement {
  readonly image?: IModelImage;
  readonly element: IAutoMovieModelElement;
  /** Per-part naming, bone attachment, local transform and direct geometry metadata. */
  readonly binding?: IModelPartBinding;
  /** Whether layout placed or shifted this part away from its binding's initial transform. */
  readonly moved?: true;
  /** Thickness of the wall that an extrusion states, which its shape has as rings by now. */
  readonly wall?: number;
  readonly forms: readonly IModelForm[];
  readonly nested?: IModelRecord;
  readonly bend?: IBentPart;
  /** The drawing has a morph target for each other shape of the part. */
  readonly formed?: true;
  frame: IAutoMovieTransform;
}
