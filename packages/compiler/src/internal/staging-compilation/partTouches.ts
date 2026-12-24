import type { IAutoMovieStagedMotion } from "@automovie/interface";

import type { IFoundTouch } from "./IFoundTouch";
import type { ITimed } from "./ITimed";
import { addressKey } from "./addressKey";
import { findFirstOver } from "./findFirstOver";
import { placeFinding } from "./placeFinding";
import { stagingFinding } from "./stagingFinding";

/**
 * Find where the pull between two bodies that stuck together passes the one at which they part.
 *
 * The whole force between them counts, as for a loose thing that sticks. Where nobody has computed
 * it, both stay together and that is told.
 *
 * @todo Read the force over the joint of two legs. Each leg reads that of its own movement now.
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
  const { passes, staging, schedule: { seconds } } = timed;
  let motion: IAutoMovieStagedMotion | null | undefined;
  return touches.map((touch) => {
    const laid = timed.touches?.find(({ relation, a }) => relation !== -1 && a === touch.a);
    if (laid === undefined || touch.until !== null) return touch;
    const { statement: met } = staging.statements[laid.meeting]!;
    if (met.type !== "meeting" || met.law.type !== "stick" || met.law.breaks === undefined) return touch;
    motion = motion === undefined ? write() : motion;
    const { address, from, to } = staging.statements[laid.relation]!;
    const key: string = addressKey(address);
    const played = motion?.relations.find(({ statement }) => addressKey(statement) === key);
    // A movement that cannot be written is told where it is written at last.
    if (!motion || played === undefined) return touch;
    if (played.force < 0) {
      passes.tell(placeFinding(staging, laid.meeting, stagingFinding({
        kind: "uncalculated",
        segments: ["law", "breaks"],
        value: met.law.breaks,
        expected: "A force between both that is known",
        reason: `Nobody has computed the force between the two that stick together at ${seconds[from]!} s, so they never part.`,
        fix: "State the masses of both bodies, or state a relation that ends when they part.",
      })), seconds[from]!);
      return touch;
    }
    const until: number | null = findFirstOver(
      motion.curves[played.force]!, met.law.breaks, { start: Math.max(begin, seconds[from]!), end: seconds[to]! }, staging.staging.tolerance.time,
    );
    return until === null ? touch : { ...touch, until };
  });
}
