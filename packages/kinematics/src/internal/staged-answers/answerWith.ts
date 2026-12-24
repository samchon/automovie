import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { StagedFinding } from "./StagedFinding";

/**
 * Answer with a value and all that is wrong with it, each finding once.
 *
 * It is a success as long as no finding is an error.
 */
export function answerWith<Value>(
  value: Value,
  findings: readonly StagedFinding[],
): IAutoMovieStagingResult<Value, Value> {
  const known: Map<string, StagedFinding> = new Map();
  for (const one of findings) {
    const name: string = [one.producer, one.kind, one.segments.join("/"), one.reason].join(
      "\n",
    );
    if (!known.has(name)) known.set(name, one);
  }
  const told: readonly StagedFinding[] = [...known.values()];
  const errors: readonly StagedFinding[] = told.filter(
    ({ severity }) => severity === "error",
  );
  const warnings: readonly StagedFinding[] = told.filter(
    ({ severity }) => severity !== "error",
  );
  const beside = warnings.length === 0 ? {} : { warnings };
  return errors.length === 0
    ? { success: true, value, ...beside }
    : { success: false, value, errors, ...beside };
}
