import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import { stagedFinding } from "../staged-motion/stagedFinding";
import { saySeconds } from "./saySeconds";

/**
 * One finding for seconds that could not be told or did not come to rest.
 *
 * @param type `coarse` when the seconds are too large for the tolerance, `open` when
 *   moments at a share did not settle.
 */
export function unsettledFinding(
  type: "coarse" | "open",
  tolerance: number,
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
  if (type === "coarse")
    return stagedFinding("AutoMovieKinematicsMomentTimes.solve", {
      kind: "range",
      value: tolerance,
      expected: "A tolerance of time that the seconds of this staging can be told apart by",
      reason: `Seconds as large as those of this staging have a rounding too close to the tolerance of ${saySeconds(tolerance)}. They are met as closely as they can be told apart.`,
      fix: "State a greater tolerance of time, or divide the staging.",
    });
  return stagedFinding("AutoMovieKinematicsMomentTimes.solve", {
    kind: "undecided",
    value: tolerance,
    expected: "Times that come to rest around the moments that lie at a share of them",
    reason: `The bounds between moments at a share still moved the times around them by more than a part of ${saySeconds(tolerance)} after they had been stretched once. The last times are played.`,
    fix: "State the least seconds of the passes around these moments.",
  });
}
