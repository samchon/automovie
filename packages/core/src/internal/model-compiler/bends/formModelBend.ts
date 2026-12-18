import type { IModelContext } from "../IModelContext";
import type { IModelForm } from "../IModelForm";
import type { IModelRod } from "../shapes/IModelRod";
import type { IModelBend } from "./IModelBend";
import { linkModelBend } from "./linkModelBend";

/** A bar form with its one solid replaced by the links it bends on. */
export function formModelBend(
  context: IModelContext,
  part: string,
  bar: IModelRod,
  form: IModelForm,
): IModelForm {
  const bend: IModelBend | undefined = context.bends.get(part);
  return bend === undefined
    ? form
    : { ...form, solids: linkModelBend(bar, form.run!, bend) };
}
