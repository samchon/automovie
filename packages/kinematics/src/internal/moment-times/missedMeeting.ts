import type { AutoMovieStagingFindingKind, IAutoMovieCompilerRegistry } from "@automovie/interface";

import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import { timesFinding } from "../path-timing/timesFinding";
import type { ICover } from "./ICover";
import { coverDistance } from "./coverDistance";
import { saySeconds } from "./saySeconds";

/**
 * One finding for a target that nobody reaches, with the distance that is left.
 *
 * What bounds a movement is told for all the time that it has. Just after it left, its
 * change of speed would always be the answer.
 *
 * @param nearest The reading at which the least distance was left. Between two readings it
 *   may be less, so the finding says about how much.
 */
export function missedMeeting(
  { goers, interval }: AutoMovieKinematicsMeetingTime.IProps,
  nearest: { readonly second: number; readonly left: number },
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
  const metres: string = `${Number(nearest.left.toPrecision(3))} m`;
  const bounds: readonly string[] = goers.map((goer: AutoMovieKinematicsMeetingTime.IGoer): string => {
    const { limit }: ICover = coverDistance(goer, Math.max(0, interval.end - goer.leaves));
    switch (limit) {
      case "speed":
        return `the greatest speed of ${goer.speed} m/s`;
      case "change":
        return "the greatest gain and loss of speed";
      case "wish":
        return "the time that it wants";
    }
  });
  return timesFinding("AutoMovieKinematicsMeetingTime.find", {
    kind: "missed",
    value: nearest.left,
    expected: `A meeting between ${saySeconds(interval.start)} and ${saySeconds(interval.end)}`,
    reason: `The target is never reached. At ${saySeconds(nearest.second)} about ${metres} are left. ${goers.length === 1 ? "What goes there is" : "Both are"} bounded by ${[...new Set(bounds)].join(" and ")}.`,
    fix: "Let it leave earlier, let the target come nearer or later, or give more time.",
  });
}
