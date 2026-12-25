import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";

/** Everything that an answer says of itself, whether it brings a value or not. */
export function findingsOf(
  answer: IAutoMovieStagingResult<unknown, unknown>,
): readonly IPasses.IFinding[] {
  return [...(answer.success ? [] : answer.errors), ...(answer.warnings ?? [])];
}
