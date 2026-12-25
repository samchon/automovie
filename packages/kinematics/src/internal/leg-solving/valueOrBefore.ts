import type { IAutoMovieStagingResult } from "@automovie/interface";

import { tellAt } from "../finding-placing/tellAt";
import type { IPasses } from "./IPasses";

/**
 * What a pass has made, or what stood before it when it has made nothing.
 *
 * So a pass that fails costs its own share alone, and the play goes on. What is
 * wrong with it is told, at the place of its caller where it names none itself.
 *
 * @param segments The place of the caller in the staging.
 * @param before The value as it came in, or the one without what the pass adds.
 */
export function valueOrBefore<Value>(
  passes: Pick<IPasses, "tell">,
  segments: readonly (string | number)[],
  answer: IAutoMovieStagingResult<Value, unknown>,
  before: Value,
): Value {
  if (answer.success) return answer.value;
  answer.errors.forEach(tellAt(passes, segments));
  return before;
}
