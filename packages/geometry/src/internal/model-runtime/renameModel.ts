import type { IModelField } from "../model-fields/IModelField";
import type { ModelField } from "../model-fields/ModelField";
import { modelFieldsOf } from "../model-fields/modelFieldsOf";
import { readModelField } from "../model-fields/readModelField";

/** Give an entry of a declaration other names, where the table of its type says that a text is one. */
export function renameModel<T extends object>(
  source: T,
  field: ModelField<T>,
  part: (id: string) => string,
  contact: (id: string) => string,
): T;
export function renameModel(
  source: object,
  field: IModelField.Reference,
  part: (id: string) => string,
  contact: (id: string) => string,
): unknown {
  return rewrite(source, field);

  function rewrite(value: unknown, reference: IModelField.Reference): unknown {
    const field: IModelField = readModelField(reference);
    if (typeof value === "string")
      return field.text === "part" || field.text === "parts"
        ? part(value)
        : field.text === "contact" || field.text === "joint" ? contact(value) : value;
    if (
      typeof value !== "object" ||
      value === null ||
      ArrayBuffer.isView(value) ||
      field.record
    )
      return value;
    if (Array.isArray(value))
      return value.map((item: unknown, i: number) =>
        rewrite(item, (i === 0 ? field.head : undefined) ?? field.list ?? {}));
    const fields: IModelField.Fields | undefined = modelFieldsOf(field, value);
    return Object.fromEntries(Object.entries(value).map(([key, item]) =>
      [key, rewrite(item, field.entries ?? fields?.[key] ?? {})]));
  }
}
