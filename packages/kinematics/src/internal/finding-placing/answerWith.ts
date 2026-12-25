import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import { distinctFindings } from "./distinctFindings";

/**
 * Give a value with everything that was found beside it, each finding once.
 *
 * An assumed number leaves the answer a success, because the work is what was asked. Any other
 * finding does not, and the value is played all the same.
 */
export function answerWith<Value>(
  value: Value,
  findings: readonly IPasses.IFinding[],
): IAutoMovieStagingResult<Value, Value> {
  const all: readonly IPasses.IFinding[] = distinctFindings(findings);
  const warnings: readonly IPasses.IFinding[] = all.filter(
    ({ severity }) => severity === "warning",
  );
  const errors: readonly IPasses.IFinding[] = all.filter(
    ({ severity }) => severity !== "warning",
  );
  const beside = warnings.length > 0 ? { warnings } : {};
  return errors.length > 0
    ? { success: false, value, errors, ...beside }
    : { success: true, value, ...beside };
}
