import type { IModelField } from "./IModelField";

/** The fields a record has at a place, by its `type` where the place tells records apart. */
export function modelFieldsOf(
  field: IModelField,
  node: object,
): IModelField.Fields | undefined {
  if (!field.types) return field.fields;
  const type: unknown = "type" in node ? node.type : undefined;
  return typeof type === "string" && Object.hasOwn(field.types, type)
    ? field.types[type]
    : undefined;
}
