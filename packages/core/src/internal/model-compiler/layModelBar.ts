import type { IAutoMovieVector3 } from "@automovie/interface";

import { formModelBar } from "./formModelBar";
import type { IModelForm } from "./IModelForm";
import type { IModelLaidService } from "./IModelLaidService";
import type { IModelBar } from "./shapes/IModelBar";
import { createModelBar } from "./shapes/createModelBar";
import type { IModelRod } from "./shapes/IModelRod";

/** A straight bar between two points of the model, as one solid. */
export function layModelBar(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  section: IModelRod,
  form?: (length: number) => IModelForm,
): IModelLaidService.ILaid {
  const bar: IModelBar = createModelBar(from, to);
  return {
    form: form?.(bar.length) ?? formModelBar(section, bar.length),
    frame: bar.frame,
  };
}
