import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { sameValue } from "../motion-measuring/sameValue";
import { sameInput } from "../span-recalling/sameInput";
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
  // Different limbs of the same body can share a unit. Retain one
  // zero-round question per limb for this play only. These calls have
  // no starting-pose history and cannot seed a later position solve.
  const tangents = new Map<string, Map<number, {
    readonly asked: AutoMovieKinematicsPoseSolve.IProps;
    readonly solved: ReturnType<IPasses["solvePose"]>;
  }>>();
  let recording: Map<string, IRecorded> | undefined;
  let preceding: ReadonlyMap<string, IPoseHistory.IChange> | undefined;
  let moment: Pick<IPoseHistory.IComponent, "second" | "side"> | undefined;
  let previous: AutoMovieKinematicsPoseSolve.IProps["staging"] | undefined;
  let statements: readonly string[] = [];
  let trying = false;
  if (replay !== undefined) replay.poses = {
    trial: (run) => {
      const outer = trying;
      trying = true;
      try {
        return run();
      } finally {
        trying = outer;
      }
    },
    begin: (changes) => {
      recording = new Map();
      preceding = changes?.some((one) => one.components)
        ? new Map(changes.map((one) => [one.unit, one]))
        : undefined;
    },
    component: (second, side, run) => {
      const outer = moment;
      moment = { second, side };
      try {
        return run();
      } finally {
        moment = outer;
      }
    },
    end: () => {
      const changes = Array.from(recording!, ([unit, entry]) => ({ unit, ...entry, after: known.get(unit) }));
      recording = undefined;
      preceding = undefined;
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
      if (trying) return solvePose(unit, asked);
      if (asked.rounds === 0 && !moment) {
        const first = asked.part.unknowns[0];
        if (!first || first.root || !first.coordinates.length ||
          (asked.boundReach !== undefined && asked.boundReach !== AutoMovieKinematicsReach.bound))
          return solvePose(unit, asked);
        const axis = first.coordinates[0]!;
        let limbs = tangents.get(unit);
        const prior = limbs?.get(axis);
        if (prior && sameInput(prior.asked, asked)) return prior.solved;
        const solved = solvePose(unit, asked);
        if (solved.success && !solved.warnings?.length && solved.value.stopped === "settled") {
          if (!limbs) tangents.set(unit, limbs = new Map());
          limbs.set(axis, { asked, solved });
        } else limbs?.delete(axis);
        return solved;
      }
      const last = known.get(unit);
      let entry = recording?.get(unit);
      if (recording !== undefined && entry === undefined)
        recording.set(unit, entry = { before: last });
      if (asked.rounds === 0) return answer(unit, asked, entry);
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
      const solved = answer(unit, former === undefined ? asked : { ...asked, former }, entry);
      // A solve that stopped on its way supplies no starting pose.
      if (solved.success && !solved.warnings?.length && solved.value.stopped === "settled")
        known.set(unit, { asked: question, part, statements, former, pose: solved.value.pose });
      else known.delete(unit);
      return solved;
    },
  };

  // Compare after selecting the starting pose and after narrowing the
  // upstream bodies. A changed producer can still give an equal input.
  function answer(
    unit: string,
    props: AutoMovieKinematicsPoseSolve.IProps,
    entry: IRecorded | undefined,
  ): ReturnType<IPasses["solvePose"]> {
    if (!entry || !moment ||
      (props.boundReach !== undefined && props.boundReach !== AutoMovieKinematicsReach.bound))
      return solvePose(unit, props);
    const { boundReach: _bound, ...asked } = props;
    const components: (IPoseHistory.IComponent | null)[] = entry.components ??= [];
    const prior = preceding?.get(unit)?.components?.[components.length];
    if (prior && Object.is(prior.second, moment.second) && prior.side === moment.side &&
      sameInput(prior.asked, asked)) {
      components.push(prior);
      return { success: true, value: prior.answer };
    }
    const result = solvePose(unit, props);
    components.push(result.success && !result.warnings?.length && result.value.stopped === "settled"
      ? { ...moment, asked, answer: result.value }
      : null);
    return result;
  }
}

interface IRecorded {
  readonly before: IPoseHistory.IAnswer | undefined;
  components?: (IPoseHistory.IComponent | null)[];
}
