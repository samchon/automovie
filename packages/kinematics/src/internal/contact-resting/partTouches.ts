import type { IAutoMovieStagedMotion } from "@automovie/interface";

import { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { ITimed } from "../leg-solving/ITimed";
import { addressKey } from "../staging-reading/addressKey";
import type { IFoundTouch } from "./IFoundTouch";

/**
 * Find where the pull between two bodies that stuck together passes the one at which they part.
 *
 * The whole force between them counts, as for a loose thing that sticks. Where nobody can tell
 * it, both stay together and that is told.
 *
 * @param timed The staging that was played, with the relations of these touches.
 * @param touches Those that were laid in it.
 * @param begin What lies before that second is finished.
 * @param write Writes the movement, or gives `null` when that fails.
 * @returns The same touches, each with its second. One that did not change is the same object.
 */
export function partTouches(
  timed: Pick<ITimed, "passes" | "staging" | "schedule" | "touches">,
  touches: readonly IFoundTouch[],
  begin: number,
  write: () => IAutoMovieStagedMotion | null,
): readonly IFoundTouch[] {
  const { passes, staging, schedule } = timed;
  const { seconds } = schedule;
  let motion: IAutoMovieStagedMotion | null | undefined;
  return touches.map((touch) => {
    const laid = timed.touches?.find(({ relation, a }) => relation !== -1 && a === touch.a);
    if (laid === undefined || touch.until !== null) return touch;
    const { statement: met } = staging.statements[laid.meeting]!;
    if (
      met.type !== "meeting" || met.law.type !== "stick" || met.law.breaks === undefined
    )
      return touch;
    motion = motion === undefined ? write() : motion;
    const { address, from, to } = staging.statements[laid.relation]!;
    const key: string = addressKey(address);
    const played: number = motion?.relations.findIndex(({ statement }) => addressKey(statement) === key) ?? -1;
    // A movement that cannot be written is told where it is written at last.
    if (!motion || played < 0) return touch;
    const { second: until, missing } = AutoMovieKinematicsLoadReading.over({
      staging,
      schedule,
      motion,
      relation: played,
      interval: { start: Math.max(begin, seconds[from]!), end: seconds[to]! },
      most: met.law.breaks,
    });
    if (missing !== null) {
      passes.tell(placeFinding(staging, laid.meeting, stagingFinding({
        kind: "missing",
        segments: ["law", "breaks"],
        value: met.law.breaks,
        expected: "A force between both that is known",
        reason: `The force between the two that stick together at ${seconds[from]!} s cannot be known, so they never part. This is missing: ${missing}.`,
        fix: "State the masses of both bodies, or state a relation that ends when they part.",
      })), seconds[from]!);
      return touch;
    }
    return until === null ? touch : { ...touch, until };
  });
}
