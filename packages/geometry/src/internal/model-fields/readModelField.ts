import type { IModelField } from "./IModelField";

/** The place a reference names. */
export function readModelField(field: IModelField.Reference): IModelField {
  return typeof field === "function" ? field() : field;
}
