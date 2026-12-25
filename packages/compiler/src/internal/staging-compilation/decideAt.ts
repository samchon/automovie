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
import {
  AutoMovieKinematicsConditionJudging,
  AutoMovieKinematicsFindingPlacing,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

/**
 * Decide the choices and the cycles whose moment has come.
 *
 * A choice reads the movement from the left. The events that come at the same second have come
 * for it, so what made its moment counts as true. Which of the groups that can be taken is
 * taken belongs to the reading. A choice of which one condition stays open takes none.
 *
 * A cycle runs as many passes as have begun before its end, and one that would begin there does
 * not run.
 *
 * @param props.staging The staging as it was read, in the numbers of `timed`.
 * @param props.motion The movement, finished at least up to the second of the decision.
 */
export function decideAt(props: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly timed: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "schedule"> & Partial<Pick<AutoMovieKinematicsStepPlaying.ITimed, "tracks">>;
  readonly motion: IAutoMovieStagedMotion;
  readonly decision: AutoMovieKinematicsStepPlaying.IDecision;
}): IAutoMovieStagingResult<readonly IAutoMovieResolvedDecision[], readonly IAutoMovieResolvedDecision[]> {
  const { staging, timed, motion, decision } = props;
  const { second } = decision;
  const errors: AutoMovieKinematicsStepPlaying.IFinding[] = [];
  const isDecided = (kind: AutoMovieKinematicsStepPlaying.DecisionKind, number: number): boolean => decision.moments.some(
    ({ type, moment }) => type === kind && moment === number,
  );

  // The plan of the leg holds no event that has come just now, and the choice has to know of it.
  const schedule: IAutoMovieResolvedSchedule = {
    ...timed.schedule,
    seconds: timed.schedule.seconds.map(
      (one, moment) => (isDecided("event", moment) ? second : one),
    ),
  };
  const known: IAutoMovieResolvedStaging = {
    ...timed.staging,
    statements: timed.staging.statements.map((one, number) => {
      // Behind the declared statements stand those that touches have added.
      const read: IAutoMovieResolvedStatement | undefined = staging.statements[number];
      return read?.statement.type === "instant" && isDecided("event", read.from) ? read : one;
    }),
  };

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
    { address, when }: IAutoMovieResolvedChoice,
  ): readonly number[] {
    const segments: readonly (string | number)[] = AutoMovieKinematicsFindingPlacing.locateStatement(
      staging.staging.statements,
      address,
    );
    const name: string = address.path.join("/");
    const taken: number[] = [];
    let isOpen: boolean = false;
    for (const [group, condition] of when.entries()) {
      const outcome: string = condition === null ? "met" : outcomeOf(condition);
      if (outcome === "met") taken.push(group);
      if (outcome !== "undecided" && outcome !== "untested") continue;
      isOpen = true;
      errors.push(
        AutoMovieKinematicsFindingPlacing.write({
          kind: "undecided",
          segments: [...segments, "groups", group, "when"],
          value: second,
          expected: "A condition of which it can be told whether it is met",
          reason: `At ${second} s nobody can tell whether this condition of "${name}" is met, so no group is taken.`,
          fix: "State what the measure lacks there, or ask for something that the staging decides.",
        }),
      );
    }
    if (isOpen) return [];
    if (taken.length === 0)
      errors.push(
        AutoMovieKinematicsFindingPlacing.write({
          kind: "missed",
          segments,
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
    const { windows } = AutoMovieKinematicsConditionJudging.judge({
      staging: known,
      schedule,
      motion,
      tracks: timed.tracks ?? [],
      statement: condition,
      interval: { start: second, end: second },
      side: "left",
      first: false,
    }).value;
    return windows[0]?.outcome.type ?? "untested";
  }
}
