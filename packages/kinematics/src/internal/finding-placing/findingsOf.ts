import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";

const NONE: readonly IPasses.IFinding[] = Object.freeze([]);

/** Everything that an answer says of itself, whether it brings a value or not. */
export function findingsOf(
  answer: IAutoMovieStagingResult<unknown, unknown>,
): readonly IPasses.IFinding[] {
  if (answer.success) return answer.warnings?.length ? [...answer.warnings] : NONE;
  return answer.warnings?.length ? [...answer.errors, ...answer.warnings] : [...answer.errors];
}
