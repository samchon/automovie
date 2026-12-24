import { parseArgs } from "node:util";

import type { IHostOption } from "./IHostOption";

/**
 * Read a command's tokens by its option records.
 *
 * A switch that is present maps to an empty list. Defaults stay with the
 * records, so a reader can tell an omitted option from a typed one.
 *
 * @throws For an unknown option, a positional token, a blank value or a second
 *   use of an option that does not repeat.
 */
export function parseHostOptions(
  command: string,
  args: readonly string[],
  options: readonly IHostOption[],
): ReadonlyMap<string, readonly string[]> {
  const given: Readonly<Record<string, unknown>> = parseArgs({
    args: [...args],
    strict: true,
    allowPositionals: false,
    options: Object.fromEntries(
      options.map((option: IHostOption): [string, IParseOption] => [
        option.name,
        { type: option.value === null ? "boolean" : "string", multiple: true },
      ]),
    ),
  }).values;
  const values: Map<string, readonly string[]> = new Map();
  for (const option of options) {
    const list: readonly (string | boolean)[] | undefined = given[
      option.name
    ] as readonly (string | boolean)[] | undefined;
    if (list === undefined) continue;
    if (list.length > 1 && option.repeats !== true)
      throw new Error(`${command} takes at most one --${option.name}.`);
    const texts: string[] = list.filter(
      (value: string | boolean): value is string => typeof value === "string",
    );
    if (texts.some((text: string): boolean => text.trim() === ""))
      throw new Error(`${command} --${option.name} must not be blank.`);
    values.set(option.name, texts);
  }
  return values;
}

/** The form of one option that `parseArgs` reads. */
interface IParseOption {
  type: "boolean" | "string";
  multiple: true;
}
