import type { IAutoMovieHumanError } from "@automovie/interface";

import type { HumanParameterForm } from "./HumanParameterForm";
import { humanParameterError } from "./humanParameterError";

/**
 * Copy authored data of one form and freeze it, or say where its form is wrong.
 *
 * Only the form is read. The ranges are settled where the data is drawn, which names what
 * it changes.
 *
 * @param value Authored data.
 * @param form Its form.
 * @param path Path of the data in the author's record.
 * @param errors Takes one error a fault.
 */
export function copyHumanParameterForm(
  value: unknown,
  form: HumanParameterForm,
  path: string,
  errors: IAutoMovieHumanError[],
): unknown {
  const refuse = (expected: string): undefined => {
    errors.push(
      humanParameterError("syntax", path, expected, "Invalid field."),
    );
    return undefined;
  };
  if (typeof form === "string")
    return typeof value === form ? value : refuse(`a ${form}`);
  if (isWords(form))
    return form.includes(value as string) ? value : refuse(form.join(" or "));
  if ("nullable" in form)
    return value === null
      ? null
      : copyHumanParameterForm(value, form.nullable, path, errors);
  if ("optional" in form)
    return value === undefined
      ? undefined
      : copyHumanParameterForm(value, form.optional, path, errors);
  if ("list" in form)
    return Array.isArray(value)
      ? Object.freeze(value.map((item: unknown, i: number): unknown =>
          copyHumanParameterForm(item, form.list, `${path}[${i}]`, errors)))
      : refuse("a list");
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return refuse("an object");
  const source: Readonly<Record<string, unknown>> = value as Readonly<Record<string, unknown>>;
  if ("named" in form)
    return Object.freeze(Object.fromEntries(Object.entries(source).map((
      [key, item],
    ): [string, unknown] =>
      [key, copyHumanParameterForm(item, form.named, `${path}.${key}`, errors)])));
  for (const key of Object.keys(source))
    if (!Object.hasOwn(form.fields, key))
      errors.push(humanParameterError("syntax", `${path}.${key}`, "no such field", "Unknown field."));
  return Object.freeze(
    Object.fromEntries(
      Object.entries(form.fields).flatMap(
        ([key, field]): [string, unknown][] => {
          const copied: unknown = copyHumanParameterForm(
            Object.hasOwn(source, key) ? source[key] : undefined,
            field,
            `${path}.${key}`,
            errors,
          );
          return copied === undefined ? [] : [[key, copied]];
        },
      ),
    ),
  );
}

function isWords(
  form: Exclude<HumanParameterForm, string>,
): form is readonly string[] {
  return Array.isArray(form);
}
