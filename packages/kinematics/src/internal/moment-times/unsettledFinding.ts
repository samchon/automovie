import type { AutoMovieStagingFindingKind, IAutoMovieCompilerRegistry } from "@automovie/interface";

import { timesFinding } from "../path-timing/timesFinding";
import { saySeconds } from "./saySeconds";

/**
 * One finding for seconds that could not be told or did not come to rest.
 *
 * @param type `coarse` when the seconds are too large for the tolerance, `open` when
 *   moments at a share did not settle, `curve` when wishes that follow a curve did not.
 */
export function unsettledFinding(
  type: "coarse" | "open" | "curve",
  tolerance: number,
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
  if (type === "coarse")
    return timesFinding("AutoMovieKinematicsMomentTimes.solve", {
      kind: "range",
      value: tolerance,
      expected: "A tolerance of time that the seconds of this staging can be told apart by",
      reason: `Seconds as large as those of this staging have a rounding too close to the tolerance of ${saySeconds(tolerance)}.`,
      fix: "State a greater tolerance of time, or divide the staging.",
    });
  if (type === "curve")
    return timesFinding("AutoMovieKinematicsMomentTimes.solve", {
      kind: "undecided",
      value: tolerance,
      expected: "Wanted seconds that come to rest on the curve that states them",
      reason: `The seconds that a curve wants still changed by more than a part of ${saySeconds(tolerance)} with the times that they gave when the search ended.`,
      fix: "Let the curve change more slowly, or give its keys at moments that its own cycle does not move.",
    });
  return timesFinding("AutoMovieKinematicsMomentTimes.solve", {
    kind: "undecided",
    value: tolerance,
    expected: "Times that come to rest around the moments that lie at a share of them",
    reason: `The bounds between moments at a share still moved the times around them by more than a part of ${saySeconds(tolerance)} when the search ended.`,
    fix: "State the least seconds of the passes around these moments.",
  });
}
