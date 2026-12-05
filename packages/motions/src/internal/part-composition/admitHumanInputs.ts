import type { IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

import { prepareAdmitHumanInputs } from "./prepareAdmitHumanInputs";

/** A shared input name must read the same frame at the same delay. */
export function admitHumanInputs(
  name: string,
  part: IAutoMovieMotionHumanPreparedPart,
  earlier: readonly IAutoMovieMotionHumanPreparedPart[],
): void {
  prepareAdmitHumanInputs(earlier)(name, part);
}
