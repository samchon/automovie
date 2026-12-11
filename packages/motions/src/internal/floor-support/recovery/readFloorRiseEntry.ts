import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { readLyingOrientation } from "./readLyingOrientation";
import { requireFloorRiseEntry } from "./requireFloorRiseEntry";

/** Distinguish sitting on the floor and the front and back lying routes. */
export function readFloorRiseEntry(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanBase.RiseEntry {
  const kind: IAutoMovieMotionHumanBase.Kind = requireFloorRiseEntry(context);
  if (kind === "seated") return "seated";
  if (kind !== "lying") return "low";
  const { turn } = readLyingOrientation(context.entry.posture);
  return Math.abs(turn) < 90 ? "supine" : "prone";
}
