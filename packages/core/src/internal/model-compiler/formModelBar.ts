import type { IModelForm } from "./IModelForm";
import { createModelRod } from "./shapes/createModelRod";
import type { IModelRod } from "./shapes/IModelRod";

/** The form of a straight bar of a length and section. */
export function formModelBar(section: IModelRod, length: number): IModelForm {
  return {
    solids: [createModelRod(section, length)],
    drawn: null,
    surface: null,
    run: length,
    ...(section.radius === undefined ? {} : { radius: section.radius }),
    nested: null,
  };
}
