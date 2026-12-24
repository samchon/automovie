import type { IAutoMovieHumanError, IAutoMovieHumanHairDesign } from "@automovie/interface";

import { humanParameterError } from "../parameter-resolution/humanParameterError";
import { listHumanHairDesignRefusals } from "./listHumanHairDesignRefusals";

/**
 * Copy an authored style and freeze it, or say what is wrong with it.
 *
 * The form of every field is read first. Only a style of the right form is
 * asked whether it can be grown.
 *
 * @param input Authored style.
 * @param path Path of the style in the author's record.
 * @param errors Takes one error a fault.
 */
export function readHumanHairDesign(input: object, path: string, errors: IAutoMovieHumanError[]): unknown {
  const start: number = errors.length;
  const result: unknown = copy(input, DESIGN, path, errors);
  if (errors.length === start)
    for (const finding of listHumanHairDesignRefusals(result as IAutoMovieHumanHairDesign))
      errors.push(humanParameterError("measurement", path, "a style that can be grown", finding));
  return result;
}

/** Form of a value: a kind, words to choose from, a list, a record, or a value that may be null. */
type Form =
  | "number"
  | "string"
  | "boolean"
  | readonly string[]
  | { readonly list: Form }
  | { readonly fields: Readonly<Record<string, Form>> }
  | { readonly nullable: Form };

function copy(value: unknown, form: Form, path: string, errors: IAutoMovieHumanError[]): unknown {
  const refuse = (expected: string): undefined => {
    errors.push(humanParameterError("syntax", path, expected, "Invalid field of a hairstyle."));
    return undefined;
  };
  if (typeof form === "string") return typeof value === form ? value : refuse(`a ${form}`);
  if (isWords(form)) return form.includes(value as string) ? value : refuse(form.join(" or "));
  if ("nullable" in form) return value === null ? null : copy(value, form.nullable, path, errors);
  if ("list" in form)
    return Array.isArray(value)
      ? Object.freeze(value.map((item: unknown, i: number): unknown => copy(item, form.list, `${path}[${i}]`, errors)))
      : refuse("a list");
  if (typeof value !== "object" || value === null || Array.isArray(value)) return refuse("an object");
  const source: Readonly<Record<string, unknown>> = value as Readonly<Record<string, unknown>>;
  for (const key of Object.keys(source))
    if (!Object.hasOwn(form.fields, key))
      errors.push(humanParameterError("syntax", `${path}.${key}`, "no such field", "Unknown field of a hairstyle."));
  return Object.freeze(Object.fromEntries(Object.entries(form.fields).map(([key, field]): [string, unknown] =>
    [key, copy(Object.hasOwn(source, key) ? source[key] : undefined, field, `${path}.${key}`, errors)])));
}

function isWords(form: Exclude<Form, string>): form is readonly string[] {
  return Array.isArray(form);
}

const POINT: Form = { fields: { bearing: "number", elevation: "number" } };

const ROPE: Form = { nullable: { fields: { strands: "number", thickness: "number", pitch: "number" } } };

const DESIGN: Form = {
  fields: {
    parts: { list: { fields: { name: "string", points: { list: POINT } } } },
    locks: {
      list: {
        fields: {
          name: "string",
          side: ["both", "one"],
          root: POINT,
          path: { list: { fields: { bearing: "number", elevation: "number", off: "number" } } },
          length: "number",
          rise: "number",
          hold: "number",
          turn: "number",
          width: "number",
          gather: "number",
          stagger: "number",
          weight: "number",
          tie: { nullable: "string" },
          rope: ROPE,
          row: "boolean",
        },
      },
    },
    ties: {
      list: {
        fields: {
          name: "string",
          place: POINT,
          off: "number",
          radius: "number",
          tail: "number",
          rope: ROPE,
          bun: { nullable: "number" },
        },
      },
    },
    hem: { nullable: { fields: { front: "number", back: "number" } } },
    loose: "number",
  },
};
