import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import { answerWith as answerStaged } from "../staged-answers/answerWith";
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
  return answerStaged(value, distinctFindings(findings));
}
