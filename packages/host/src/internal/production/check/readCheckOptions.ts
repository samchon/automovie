import { parseHostOptions } from "../../command/parseHostOptions";
import { readHostOption } from "../../command/readHostOption";
import { CHECK_OPTIONS } from "./CHECK_OPTIONS";
import type { IReadCheckOptionsResult } from "./IReadCheckOptionsResult";

/**
 * Admit the CLI's production check module, subjects, selected checks and one
 * optional gate. Status is read-only without `--run`. A gate evaluates its
 * whole stage even when `--only` limits execution to named check IDs.
 *
 * @param args The tokens after the command, excluding the executable name.
 * @returns Production-relative module path, selection and output mode.
 * @throws On malformed options, blank values or a repeated single-value
 *   option.
 */
export function readCheckOptions(
  args: readonly string[],
): IReadCheckOptionsResult {
  const values: ReadonlyMap<string, readonly string[]> = parseHostOptions(
    "check",
    args,
    CHECK_OPTIONS,
  );
  return {
    module: readHostOption(values.get("module")?.[0], CHECK_OPTIONS, "module"),
    explicitModule: values.has("module"),
    subjects: [...new Set(values.get("subject") ?? [])],
    only: [...new Set(values.get("only") ?? [])],
    require: values.get("require")?.[0] ?? null,
    run: values.has("run"),
    json: values.has("json"),
  };
}
