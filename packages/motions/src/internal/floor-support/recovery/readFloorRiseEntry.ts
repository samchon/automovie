import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { readLyingOrientation } from "./readLyingOrientation";
import { requireFloorRiseEntry } from "./requireFloorRiseEntry";

/** Select the prone route at a quarter turn from supine. */
export function readFloorRiseEntry(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanBase.RiseEntry {
  const kind: IAutoMovieMotionHumanBase.Kind = requireFloorRiseEntry(context);
  if (kind !== "lying") return "low";
  const { turn } = readLyingOrientation(context.entry.posture);
  return Math.abs(turn) < 90 ? "supine" : "prone";
}
