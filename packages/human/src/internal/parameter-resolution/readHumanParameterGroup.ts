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
 *
 * Every fault adds an error, and the copy is mended so that it reads again
 * without one. A number outside its range becomes the nearest admitted one. An
 * optional field that cannot be read is left out, and a required one takes the
 * average. Where the average has none, the group around it cannot be read. Of
 * optional fields that contradict each other the last in the order of the fields
 * is left out.
 *
 * @param average Group of an average person that stands in for required fields.
 * @returns The mended group, or `undefined` where the input is no group.
 */
export function readHumanParameterGroup(
  input: unknown,
  fields: Readonly<Record<string, IHumanParameterRule>>,
  path: string,
  external: boolean,
  errors: IAutoMovieHumanError[],
  check?: IHumanParameterGroup["check"],
  average?: unknown,
): Readonly<Record<string, unknown>> | undefined {
  return readGroup(
    input,
    fields,
    path,
    external,
    errors,
    check,
    average,
  ).mended;
}

/** What a field says, and what stands in its place. Both are `undefined` where nothing can be read. */
interface IReading<T = unknown> {
  readonly stated: T | undefined;
  readonly mended: T | undefined;
}

type IGroup = Readonly<Record<string, unknown>>;

const UNREAD: IReading<never> = { stated: undefined, mended: undefined };

function readGroup(
  input: unknown,
  fields: Readonly<Record<string, IHumanParameterRule>>,
  path: string,
  external: boolean,
  errors: IAutoMovieHumanError[],
  check: IHumanParameterGroup["check"],
  average: unknown,
): IReading<IGroup> {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    errors.push(
      humanParameterError(
        "syntax",
        path,
        "an object",
        "Expected a measurement group.",
      ),
    );
    return UNREAD;
  }
  const source: IGroup = input as IGroup;
  const typical: IGroup | undefined = average as IGroup | undefined;
  /** Relations are judged on what was stated, never on what stands in for it. */
  const stated: Record<string, unknown> = {};
  const mended: Record<string, unknown> = {};
  let complete: boolean = true;
  const start: number = errors.length;
  const keys: string[] = Object.keys(fields);
  for (const key of keys) {
    const rule: IHumanParameterRule = fields[key]!;
    const value: unknown = Object.hasOwn(source, key) ? source[key] : undefined;
    const field: string = `${path}.${key}`;
    if (value === undefined && !rule.optional)
      errors.push(humanParameterError("syntax", field, "a required value", "Missing observation."));
    const reading: IReading = value === undefined
      ? UNREAD
      : readField(value, rule, field, external, errors, typical?.[key]);
    if (reading.stated !== undefined) stated[key] = reading.stated;
    const kept: unknown = reading.mended ??
      (rule.optional ? undefined : typicalOf(rule, field, typical?.[key]));
    if (kept !== undefined) mended[key] = kept;
    else if (!rule.optional) complete = false;
  }
  if (check !== undefined) {
    const before: number = errors.length;
    check(stated, path, errors);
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
    // Each round leaves one field out, so the rounds end.
    if (complete)
      for (
        let last: string | undefined;
        (last =
        check(mended, path, [])[0]?.at(-1)) !== undefined;
      )
        delete mended[last];
  }
  humanParameterExtraFields(
    source,
    fields,
    path,
    errors,
    path === "$" || path === "$.parameters",
  );
  return {
    stated: Object.freeze(stated),
    mended: complete ? Object.freeze(mended) : undefined,
  };
}

/** Read one value under its rule. */
function readField(
  value: unknown, rule: IHumanParameterRule, field: string, external: boolean,
  errors: IAutoMovieHumanError[], average: unknown,
): IReading {
  const alike = (read: unknown): IReading => ({ stated: read, mended: read });
  switch (rule.type) {
    case "group":
      return readGroup(
        value,
        rule.fields,
        field,
        external,
        errors,
        rule.check,
        average,
      );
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
        return UNREAD;
      }
      const number: number = value as number;
      if (
        number >= rule.min &&
        number <= rule.max &&
        (!rule.integer ||
        Number.isInteger(number))
      )
        return alike(number === 0 ? 0 : number);
      errors.push(humanParameterError(
        "measurement",
        field,
        `${rule.integer ? "an integer" : "a number"} in [${rule.min}, ${rule.max}]`,
        "Observation outside its declared domain.",
        number,
      ));
      // Neither infinity nor NaN is a measure, so nothing lies near it.
      if (!Number.isFinite(number)) return UNREAD;
      const near: number = Math.min(rule.max, Math.max(rule.min, number));
      return {
        stated: undefined,
        mended: rule.integer ? Math.round(near) : near,
      };
    }
    case "choice":
    case "variant":
      if (
        rule.type === "variant" &&
        typeof value === "object" &&
        value !== null
      ) {
        const before: number = errors.length;
        const read: unknown = rule.read(value, field, errors);
        return errors.length > before ? UNREAD : alike(read);
      }
      if (
        external &&
        (typeof value !== "string" ||
        !Object.hasOwn(rule.values, value))
      ) {
        errors.push(
          humanParameterError(
            "syntax",
            field,
            Object.keys(rule.values).join(" or "),
            "Unknown category.",
          ),
        );
        return UNREAD;
      }
      return alike(value);
    case "record": {
      const before: number = errors.length;
      const read: unknown = rule.read(value, field, errors);
      return errors.length > before ? UNREAD : alike(read);
    }
    case "color":
      if (
        (external &&
        typeof value !== "string") ||
        !/^#[0-9A-Fa-f]{6}$/.test(value as string)
      ) {
        errors.push(
          humanParameterError(
            "syntax",
            field,
            "an sRGB #RRGGBB colour",
            "Invalid colour.",
          ),
        );
        return UNREAD;
      }
      return alike(value);
  }
}

/** What stands in for a required field: the average, or a group whose fields may all be left out. */
function typicalOf(
  rule: IHumanParameterRule,
  field: string,
  average: unknown,
): unknown {
  const value: unknown = average ?? (rule.type === "group" ? {} : undefined);
  return value === undefined
    ? undefined
    : readField(value, rule, field, false, [], average).mended;
}
