import type { IAutoMovieStagedMotion } from "@automovie/interface";

import { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { ITimed } from "../leg-solving/ITimed";
import { addressKey } from "../staging-reading/addressKey";
import type { IFoundTouch } from "./IFoundTouch";
import type { ITouch } from "./ITouch";

/**
 * Find where the pull between two bodies that stuck together passes the one at which they part.
 *
 * The whole force between them counts, as for a loose thing that sticks. Where nobody can tell
 * it, both stay together and that is told. So is a time in which it was only read at single seconds.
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
  const laidTouches: readonly ITouch[] | undefined = timed.touches;
  if (!laidTouches?.length || touches.length === 0) return touches;
  let motion: IAutoMovieStagedMotion | null | undefined;
  let reader: AutoMovieKinematicsLoadReading.IReader | undefined;
  let byFrame: Map<ITouch["a"], ITouch> | undefined;
  let byAddress: Map<string, number> | undefined;
  let nextTouch: number = 0;
  let nextRelation: number = 0;
  let changed: IFoundTouch[] | undefined;
  for (let index: number = 0; index < touches.length; ++index) {
    const touch: IFoundTouch = touches[index]!;
    if (touch.until !== null) continue;
    // Stop each scan at the requested occurrence. Reversed requests use the prefix already seen.
    byFrame ??= new Map();
    while (!byFrame.has(touch.a) && nextTouch < laidTouches.length) {
      const candidate: ITouch = laidTouches[nextTouch++]!;
      if (candidate.relation === -1) continue;
      const frame: ITouch["a"] = candidate.a;
      if (!byFrame.has(frame)) byFrame.set(frame, candidate);
    }
    const laid: ITouch | undefined = byFrame.get(touch.a);
    if (laid === undefined) continue;
    const { statement: met } = staging.statements[laid.meeting]!;
    if (
      met.type !== "meeting" || met.law.type !== "stick" || met.law.breaks === undefined
    )
      continue;
    // A movement that cannot be written is told where it is written at last.
    if (motion === undefined) motion = write();
    if (motion === null) break;
    const { address, from, to } = staging.statements[laid.relation]!;
    const key: string = addressKey(address);
    byAddress ??= new Map();
    while (!byAddress.has(key) && nextRelation < motion.relations.length) {
      const name: string = addressKey(motion.relations[nextRelation]!.statement);
      if (!byAddress.has(name)) byAddress.set(name, nextRelation);
      ++nextRelation;
    }
    const played: number | undefined = byAddress.get(key);
    if (played === undefined) continue;
    reader ??= AutoMovieKinematicsLoadReading.prepare({ staging, schedule, motion });
    const { second: until, missing, unproved } = reader.over({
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
      continue;
    }
    if (unproved)
      passes.tell(placeFinding(staging, laid.meeting, stagingFinding({
        kind: "undecided",
        severity: "warning",
        segments: ["law", "breaks"],
        value: met.law.breaks,
        expected: "A force between both that is bounded at every second",
        reason: `Between ${unproved.start} s and ${unproved.end} s the force between the two that stick together was read at single seconds alone. It may pass ${met.law.breaks} N between them, so they could part earlier.`,
        fix: "Let nothing else bear the body with it, or state a relation that ends when they part.",
      })), unproved.start);
    if (until !== null) {
      changed ??= touches.slice();
      changed[index] = { ...touch, until };
    }
  }
  return changed ?? touches;
}
