import type { IAutoMovieMotionHumanGrip } from "@automovie/interface";

import type { IMechanismRow } from "./IMechanismRow";
import { MECHANISMS } from "./MECHANISMS";

/** The row of an authored mechanism. */
export function mechanismOf(
  type: IAutoMovieMotionHumanGrip.IMechanism["type"],
): IMechanismRow {
  return MECHANISMS[type];
}
