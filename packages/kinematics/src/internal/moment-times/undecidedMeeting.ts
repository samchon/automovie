import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import { stagedFinding } from "../staged-motion/stagedFinding";
import { saySeconds } from "./saySeconds";

/**
 * One finding for an uncertified moving-target search that exhausted its interval without
 * finding a meeting or proving that none occurred between readings.
 */
export function undecidedMeeting(
  { interval }: AutoMovieKinematicsMeetingTime.IProps,
  second: number,
  left: number,
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
  const metres: string = `${Number(left.toPrecision(3))} m`;
  return stagedFinding("AutoMovieKinematicsMeetingTime.find", {
    kind: "undecided",
    value: left,
    expected: `A meeting between ${saySeconds(interval.start)} and ${saySeconds(interval.end)}`,
    reason: `No sampled reading reached the moving target (least left was about ${metres} at ${saySeconds(second)}), and a meeting between readings could not be excluded.`,
    fix: "Allow more time, add a key where the target comes within reach, or supply a certified motion bound.",
  });
}
