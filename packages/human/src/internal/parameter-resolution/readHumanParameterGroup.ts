import type { IAutoMovieHumanError } from "@automovie/interface";

import type { IHumanParameterGroup } from "./IHumanParameterGroup";
import type { IHumanParameterRule } from "./IHumanParameterRule";
import { humanParameterError } from "./humanParameterError";
import { humanParameterExtraFields } from "./humanParameterExtraFields";

/**
 * Copy fields in declaration order and freeze each group independently.
 *
 * Only external JSON needs grammar checks. Domain constraints apply equally to
 * typed observations. Missing optional observations never become zero.
 */
export function readHumanParameterGroup(
  input: unknown,
  fields: Readonly<Record<string, IHumanParameterRule>>,
  path: string,
  external: boolean,
  errors: IAutoMovieHumanError[],
  check?: IHumanParameterGroup["check"],
): Readonly<Record<string, unknown>> {
  const result: Record<string, unknown> = {};
  if (
    external &&
    (input === null || typeof input !== "object" || Array.isArray(input))
  ) {
    errors.push(
      humanParameterError(
        "syntax",
        path,
        "an object",
        "Expected a measurement group.",
      ),
    );
    return result;
  }
  const source: Record<string, unknown> = input as Record<string, unknown>;
  const start: number = errors.length;
  const keys: string[] = Object.keys(fields);
  for (const key of keys) {
    const rule: IHumanParameterRule = fields[key]!;
    const value: unknown = Object.hasOwn(source, key) ? source[key] : undefined;
    const field: string = `${path}.${key}`;
    if (value === undefined) {
      if (!rule.optional)
        errors.push(humanParameterError("syntax", field, "a required value", "Missing observation."));
      continue;
    }
    switch (rule.type) {
      case "group":
        result[key] =
          readHumanParameterGroup(value, rule.fields, field, external, errors, rule.check);
        break;
      case "range": {
        if (external && typeof value !== "number") {
          errors.push(
            humanParameterError(
              "syntax",
              field,
              "a number",
              "Invalid numeric field.",
            ),
          );
          break;
        }
        const number: number = value as number;
        if (
          !(number >= rule.min &&
          number <= rule.max) ||
          (rule.integer &&
          !Number.isInteger(number))
        )
          errors.push(humanParameterError(
            "measurement",
            field,
            `${rule.integer ? "an integer" : "a number"} in [${rule.min}, ${rule.max}]`,
            "Observation outside its declared domain.",
            number,
          ));
        else result[key] = number === 0 ? 0 : number;
        break;
      }
      case "choice":
      case "variant":
        if (rule.type === "variant" && typeof value === "object" && value !== null)
          result[key] = rule.read(value, field, errors);
        else if (
          external &&
          (typeof value !== "string" ||
          !Object.hasOwn(rule.values, value))
        )
          errors.push(humanParameterError("syntax", field, Object.keys(rule.values).join(" or "), "Unknown category."));
        else result[key] = value;
        break;
      case "color":
        if (
          (external &&
          typeof value !== "string") ||
          !/^#[0-9A-Fa-f]{6}$/.test(value as string)
        )
          errors.push(humanParameterError("syntax", field, "an sRGB #RRGGBB colour", "Invalid colour."));
        else result[key] = value;
        break;
    }
  }
  if (check !== undefined) {
    const before: number = errors.length;
    check(result, path, errors);
    // Each phase is already ordered. Merge only when both phases failed.
    // A stable sort preserves the ordering of findings within a child.
    if (before > start && errors.length > before) {
      const local: IAutoMovieHumanError[] = errors.splice(start);
      function fieldIndex(error: IAutoMovieHumanError): number {
        const offset: number = path.length + 1;
        const end: number = error.path.indexOf(".", offset);
        return keys.indexOf(
          error.path.slice(offset, end < 0 ? undefined : end),
        );
      }
      local.sort((a: IAutoMovieHumanError, b: IAutoMovieHumanError): number =>
        fieldIndex(a) - fieldIndex(b),
      );
      for (const error of local) errors.push(error);
    }
  }
  humanParameterExtraFields(
    source,
    fields,
    path,
    errors,
    path === "$" || path === "$.parameters",
  );
  return Object.freeze(result);
}
