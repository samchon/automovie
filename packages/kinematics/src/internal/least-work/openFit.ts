import type { StagedFinding } from "../staged-answers/StagedFinding";
import { stagedFinding } from "../staged-motion/stagedFinding";

/**
 * Tell that a written curve was compared with its movement at single seconds and is not bounded between
 * all of them.
 *
 * @param producer The service that wrote it.
 */
export function openFit(
  name: string,
  tolerance: number,
  start: number,
  end: number,
  producer: string = "AutoMovieKinematicsBaseLaying.lay",
): StagedFinding {
  return {
    ...stagedFinding(producer, {
      kind: "undecided",
      value: `${start} to ${end} s`,
      expected: `A curve that stays within ${tolerance} of its movement at every second`,
      reason: `The curve of ${name} was compared with its movement at single seconds between ${start} and ${end} s. Nothing bounds the movement closely enough between them.`,
      fix: "Key it where it has to be exact, or state it in a frame whose rule neither jumps nor meets a hull, a mesh or graded ground there.",
    }),
    severity: "warning",
  };
}
