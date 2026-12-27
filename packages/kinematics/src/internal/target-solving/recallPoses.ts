import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { sameValue } from "../motion-measuring/sameValue";
import type { IPoseHistory } from "./IPoseHistory";

/**
 * Let a pose that is asked once more in one play begin at the answer that it had.
 *
 * A play leads a step anew under the masses that it has moved, and corrects a time more than once. The question
 * has the same name and the same statements then, and its answer hardly moves. One that is asked again word for
 * word begins where it began before, so that a kept answer to it is found.
 */
export function recallPoses(
  { solvePose }: Pick<IPasses, "solvePose">,
  replay?: ITimed["replay"],
): Pick<IPasses, "solvePose"> {
  const known: Map<string, IPoseHistory.IAnswer> = new Map();
  let recording: Map<string, IPoseHistory.IAnswer | undefined> | undefined;
  let previous: AutoMovieKinematicsPoseSolve.IProps["staging"] | undefined;
  let statements: readonly string[] = [];
  if (replay !== undefined) replay.poses = {
    begin: () => { recording = new Map(); },
    end: () => {
      const changes = Array.from(recording!, ([unit, before]) => ({ unit, before, after: known.get(unit) }));
      recording = undefined;
      return changes;
    },
    restore: (changes) => {
      // A failed replay must leave even the first question where it was.
      if (
        !changes.every(({ unit, before }) => sameValue(known.get(unit), before))
      )
        return false;
      for (const { unit, after } of changes) {
        if (after === undefined) known.delete(unit);
        else known.set(unit, after);
      }
      return true;
    },
  };
  return {
    solvePose: (unit, asked) => {
      if (asked.rounds === 0) return solvePose(unit, asked);
      const last = known.get(unit);
      if (recording !== undefined && !recording.has(unit))
        recording.set(unit, last);
      const { staging, part: { unknowns, statements: active }, near, guess, masses, kept, bases, reach, rates, moved } = asked;
      if (previous !== staging) {
        statements = staging.statements.map(({ statement }) => statement.id);
        previous = staging;
      }
      const part = { unknowns, statements: active };
      const question = { near, guess, masses, kept, bases, reach, rates, moved };
      const former = last === undefined || !sameValue(last.part, part) || !sameValue(last.statements, statements)
        ? undefined
        : sameValue(last.asked, question) ? last.former : last.pose;
      const solved = solvePose(unit, former === undefined ? asked : { ...asked, former });
      // A solve that stopped on its way supplies no starting pose.
      if (solved.value?.stopped === "settled")
        known.set(unit, { asked: question, part, statements, former, pose: solved.value.pose });
      else known.delete(unit);
      return solved;
    },
  };
}
