import type {
  IAutoMovieJudgement,
  IAutoMovieResolvedChoice,
  IAutoMovieResolvedDecision,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsFindingPlacing } from "../../services/AutoMovieKinematicsFindingPlacing";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { prepareConditionJudge } from "../condition-judging/prepareConditionJudge";

/**
 * Decide the choices and the cycles whose moment has come.
 *
 * A choice reads the movement from the left. The events that come at the same second have come
 * for it, so what made its moment counts as true. Without a seed, groups are tested in
 * declaration order and the first met group is taken without evaluating later groups; an earlier
 * undecided condition leaves the choice undecided. With a seed, every group's condition is tested
 * and any undecided condition leaves the choice undecided.
 *
 * A cycle runs as many passes as have begun before its end, and one that would begin there does
 * not run.
 *
 * @param props.staging The staging as it was read, in the numbers of `timed`.
 * @param props.motion The movement, finished at least up to the second of the decision.
 */
export function decideAt(props: {
  readonly debit?: AutoMovieKinematicsStepPlaying.IPasses["debit"];
  readonly staging: IAutoMovieResolvedStaging;
  readonly timed: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "schedule"> & Partial<Pick<AutoMovieKinematicsStepPlaying.ITimed, "tracks">>;
  readonly motion: IAutoMovieStagedMotion;
  readonly decision: AutoMovieKinematicsStepPlaying.IDecision;
}): IAutoMovieStagingResult<readonly IAutoMovieResolvedDecision[], readonly IAutoMovieResolvedDecision[]> {
  const { staging, timed, motion, decision } = props;
  const judgeOn = prepareConditionJudge();
  const tracks = timed.tracks ?? [];
  const { second } = decision;
  const errors: AutoMovieKinematicsStepPlaying.IFinding[] = [];
  const decisions = new Map<AutoMovieKinematicsStepPlaying.DecisionKind, Set<number>>();
  for (const { type, moment } of decision.moments) {
    let group = decisions.get(type);
    if (!group) decisions.set(type, (group = new Set()));
    group.add(moment);
  }
  const isDecided = (
    kind: AutoMovieKinematicsStepPlaying.DecisionKind,
    number: number,
  ): boolean =>
    decisions.get(kind)?.has(number) ?? false;

  let schedule: IAutoMovieResolvedSchedule = timed.schedule;
  let known: IAutoMovieResolvedStaging = timed.staging;

  const value: readonly IAutoMovieResolvedDecision[] = [
    ...staging.choices
      .filter(({ moment }) => isDecided("choice", moment))
      .map((choice): IAutoMovieResolvedDecision => ({ type: "taken", address: choice.address, groups: groupsOf(choice) })),
    ...staging.cycles
      .filter(({ until }) => isDecided("run", until))
      .map(({ address, begins, passes }): IAutoMovieResolvedDecision => ({
        type: "run",
        address,
        passes: begins.slice(0, passes).filter((begin) => timed.schedule.seconds[begin]! < second - staging.staging.tolerance.time).length,
      })),
  ];
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };

  /** Numbers of the groups that can be taken. */
  function groupsOf(
    { address, choice, when }: IAutoMovieResolvedChoice,
  ): readonly number[] {
    props.debit?.("operations");
    let place: readonly (string | number)[] | undefined;
    const segments = () => {
      place ??= AutoMovieKinematicsFindingPlacing.locateStatement(
        staging.staging.statements,
        address,
      );
      return place;
    };
    const name: string = address.path.join("/");
    const seeded: boolean = choice.seed !== undefined;
    const taken: number[] = [];
    let isOpen: boolean = false;
    for (const [group, condition] of when.entries()) {
      const outcome: string = condition === null ? "met" : outcomeOf(condition);
      if (outcome === "met") {
        if (!seeded) return [group];
        taken.push(group);
        continue;
      }
      if (outcome !== "undecided" && outcome !== "untested") continue;
      isOpen = true;
      errors.push(
        AutoMovieKinematicsFindingPlacing.write({
          kind: "undecided",
          segments: [...segments(), "groups", group, "when"],
          value: second,
          expected: "A condition of which it can be told whether it is met",
          reason: `At ${second} s nobody can tell whether this condition of "${name}" is met, so no group is taken.`,
          fix: "State what the measure lacks there, or ask for something that the staging decides.",
        }),
      );
      if (!seeded) return [];
    }
    if (isOpen) return [];
    if (taken.length === 0)
      errors.push(
        AutoMovieKinematicsFindingPlacing.write({
          kind: "missed",
          segments: segments(),
          value: second,
          expected: "A group whose condition is met at the moment of choice",
          reason: `At ${second} s no group of "${name}" can be taken, so nothing of it happens.`,
          fix: "Add a group without a condition for this case.",
        }),
      );
    return taken;
  }

  function outcomeOf(
    condition: IAutoMovieResolvedStatement,
  ): IAutoMovieJudgement.IWindow["outcome"]["type"] {
    // Only a condition read on this very decision needs its newly arrived events.
    if (schedule === timed.schedule && decisions.has("event")) {
      const seconds = timed.schedule.seconds.slice();
      for (const moment of decisions.get("event")!) seconds[moment] = second;
      schedule = { ...timed.schedule, seconds };
      known = {
        ...timed.staging,
        statements: timed.staging.statements.map((one, number) => {
          const read: IAutoMovieResolvedStatement | undefined = staging.statements[number];
          return read?.statement.type === "instant" && isDecided("event", read.from) ? read : one;
        }),
      };
    }
    const { windows } = judgeOn({
      staging: known,
      schedule,
      motion,
      tracks,
      statement: condition,
      interval: { start: second, end: second },
      side: "left",
      first: false,
    }).value;
    return windows[0]?.outcome.type ?? "untested";
  }
}
