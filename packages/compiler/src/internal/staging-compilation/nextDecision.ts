import type {
  IAutoMovieJudgement,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedMotion,
  IAutoMovieStagingCycleEnd,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMovieKinematicsConditionJudging,
  AutoMovieKinematicsFindingPlacing,
  AutoMovieKinematicsStagingNaming,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

import { nextLocks } from "./nextLocks";
import { nextTies } from "./nextTies";

/** The order in which moments of one second are taken. */
const ORDER: readonly AutoMovieKinematicsStepPlaying.DecisionKind[] = ["event", "cut", "choice", "run"];

/**
 * Find the next second at which something is decided, or `null` when nothing is up to the end.
 *
 * An event is looked for in the finished movement alone. So one that is found is certain when
 * every step that begins before it has ended, and until then an earlier one may still come. The
 * moments of the plan are known without a movement: the first call-off of something in force,
 * the moments of choices and the ends of cycles that finish their pass.
 *
 * Events within the tolerance of time come at one second, the first of them. One that lies
 * within it beside a moment of the plan comes with that moment. Where a lock begins or ceases to
 * hold with its condition, that is a decision too, and so is a tie of a rig that engages, lets go or
 * turns back.
 *
 * Where nobody can tell whether an event has come before, that is told beside the answer.
 *
 * @param props.staging The staging as it was read, in the numbers of `timed`. The one that is
 *   played does not hold the events that have not come.
 * @param props.cut Number of the moment that calls off the first statement in force, or `null`.
 * @param props.motion Writes the movement as far as it is worked out, or gives `null` where that
 *   cannot be done. It is asked once at most, and only when something has to be measured.
 * @param props.finished The second up to which each body is finished.
 */
export function nextDecision(props: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly timed: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "schedule"> & Partial<Pick<AutoMovieKinematicsStepPlaying.ITimed, "tracks">>;
  readonly cut: number | null;
  readonly motion: () => IAutoMovieStagedMotion | null;
  readonly leg: Pick<AutoMovieKinematicsStepPlaying.ILeg, "second" | "passed" | "locks" | "ties">;
  readonly finished: Float64Array;
  readonly horizon?: number;
}): IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.IDecision | null, AutoMovieKinematicsStepPlaying.IDecision | null> {
  const { staging, timed, cut, leg, finished, horizon = Infinity } = props;
  const { seconds } = timed.schedule;
  let written: IAutoMovieStagedMotion | null | undefined;
  const motion = (): IAutoMovieStagedMotion | null => (written === undefined
    ? (written = props.motion())
    : written);
  const tolerance: number = staging.staging.tolerance.time;
  const keys: readonly string[] = AutoMovieKinematicsStagingNaming.nameMoments(staging);
  const planned: readonly IComing[] = listPlanned();
  const plannedSecond: number = Math.min(
    horizon,
    ...planned.map((one) => one.second),
  );
  // Cap dynamic scanning to the earliest known planned decision plus time tolerance
  // (preserving event-to-planned snapping within `tolerance` at the boundary).
  const limit: number = plannedSecond < Infinity ? plannedSecond + tolerance : Infinity;
  const boundedFinished: Float64Array = limit < Infinity
    ? Float64Array.from(finished, (value) => Math.min(value, limit))
    : finished;
  const judged: readonly IJudged[] = staging.statements.flatMap(judge);
  const events: readonly IComing[] = judged.flatMap(
    ({ event: { from }, judgement: { first } }): readonly IComing[] =>
      first === null ? [] : [{ type: "event", moment: from, second: first }],
  );

  const locked: ReturnType<typeof nextLocks> = nextLocks({
    staging,
    timed,
    motion,
    leg,
    finished: boundedFinished,
  });
  const tied: ReturnType<typeof nextTies> = nextTies({
    staging,
    timed,
    motion,
    leg,
    finished: boundedFinished,
  });
  const second: number = Math.min(
    ...planned.map((one) => one.second),
    ...events.map(settledSecond),
    ...locked.changes.map((one) => one.second),
    ...tied.changes.map((one) => one.second),
  );
  const moments: readonly AutoMovieKinematicsStepPlaying.IDecisionMoment[] = [
    ...events.filter((one) => one.second <= second + tolerance),
    ...planned.filter((one) => one.second === second),
  ]
    .sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type) || a.moment - b.moment)
    .map(({ type, moment }) => ({ type, moment }));
  const locks: AutoMovieKinematicsStepPlaying.IDecision["locks"] = locked.changes.filter(
    (one) => one.second === second,
  );
  const ties: NonNullable<AutoMovieKinematicsStepPlaying.IDecision["ties"]> = tied.changes.filter(
    (one) => one.second === second,
  );
  const value: AutoMovieKinematicsStepPlaying.IDecision | null = second === Infinity
    ? null
    : { second, moments, locks, ...(ties.length === 0 ? {} : { ties }) };
  const errors: readonly AutoMovieKinematicsStepPlaying.IFinding[] = [
    ...judged.flatMap(tellOpen),
    ...[...locked.findings, ...tied.findings].filter((one) => one.second <= second).map((
      { finding },
    ) => finding),
  ];
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };

  /** The second of an event, or that of a moment of the plan which nobody can tell from it. */
  function settledSecond(event: IComing): number {
    const near: readonly number[] = planned.map((one) => one.second).filter(
      (one) => Math.abs(one - event.second) <= tolerance,
    );
    return near.length === 0 ? event.second : Math.min(...near);
  }

  function listPlanned(): readonly IComing[] {
    const all: AutoMovieKinematicsStepPlaying.IDecisionMoment[] = [];
    const at: number[] = [];
    const add = (type: AutoMovieKinematicsStepPlaying.DecisionKind, moment: number, known: number): void => {
      // One that waits for something that has not come is decided in a later leg.
      if (Number.isNaN(seconds[known]!)) return;
      all.push({ type, moment });
      at.push(Math.max(leg.second, seconds[known]!));
    };
    if (cut !== null && !leg.passed.has(keys[cut]!)) add("cut", cut, cut);
    for (const { moment } of staging.choices) {
      // It never comes while it is open, but the moment that the author names does.
      const named: number | undefined = staging.durations.find(
        ({ to, least, most }) => to === moment && least === 0 && most === 0,
      )?.from;
      if (named !== undefined) add("choice", moment, named);
    }
    for (const { address, until } of staging.cycles) {
      const end: IAutoMovieStagingCycleEnd | undefined = AutoMovieKinematicsStagingNaming.cycleAt(
        staging.staging.statements,
        address,
      )?.until;
      if (end?.type === "moment" && end.pass === "finished")
        add("run", until, until);
    }
    return all.map((one, index) => ({ ...one, second: at[index]! }));
  }

  /** Judge a statement when it is an event that has not come yet and may come now. */
  function judge(event: IAutoMovieResolvedStatement): readonly IJudged[] {
    const { statement, from } = event;
    if (
      statement.type !== "instant" ||
      statement.at?.type !== "event" ||
      leg.passed.has(keys[from]!)
    )
      return [];
    const start: number = Math.max(
      leg.second,
      seconds[0]!,
      ...staging.durations.filter(({ to, least }) => to === from && least !== -Infinity).map((
        one,
      ) => seconds[one.from]! + one.least),
    );
    const end: number = Math.min(
      seconds[1]!,
      ...AutoMovieKinematicsStagingNaming.bodiesOfStatement(staging.statements, event).map((body) => boundedFinished[body]!),
    );
    // The second of what it waits for is no number while that has not come, and then this is false too.
    if (!(start <= end)) return [];
    const measured: IAutoMovieStagedMotion | null = motion();
    if (measured === null) return [];
    const answer: IAutoMovieStagingResult<IAutoMovieJudgement, IAutoMovieJudgement> = AutoMovieKinematicsConditionJudging.judge(
      {
        staging: timed.staging,
        schedule: timed.schedule,
        motion: measured,
        tracks: timed.tracks ?? [],
        statement: event,
        interval: { start, end },
        side: "right",
        first: true,
      },
    );
    return [
      {
        event,
        judgement: answer.value,
        errors: answer.success ? [] : answer.errors,
      },
    ];
  }

  /** Tell the time before the end of the leg in which an event may have come unseen. */
  function tellOpen(
    { event, judgement, errors: found }: IJudged,
  ): readonly AutoMovieKinematicsStepPlaying.IFinding[] {
    const segments: readonly (string | number)[] = AutoMovieKinematicsFindingPlacing.locateStatement(
      staging.staging.statements,
      event.address,
    );
    if (
      moments.some(({ type, moment }) => type === "event" && moment === event.from)
    )
      return found.map((
      one,
    ) => ({ ...one, segments }));
    const open: IAutoMovieJudgement.IWindow | undefined = judgement.windows.find(
      ({ interval, outcome }) => interval.start < second && (outcome.type === "undecided" || outcome.type === "untested"),
    );
    if (open === undefined) return [];
    const { start, end } = open.interval;
    return [
      AutoMovieKinematicsFindingPlacing.write({
        kind: "undecided",
        segments,
        value: [start, end],
        expected: "An event of which it can be told whether it comes",
        reason: `From ${start} to ${end} s nobody can tell whether "${event.address.path.join("/")}" comes true. It is played as if it does not.`,
        fix: "State what the measure lacks there, or let the event wait from a later moment.",
      }),
    ];
  }
}

/** A moment at which something is decided, with its second. */
interface IComing extends AutoMovieKinematicsStepPlaying.IDecisionMoment {
  readonly second: number;
}

/** An event that was judged as far as its bodies are finished. */
interface IJudged {
  readonly event: IAutoMovieResolvedStatement;
  readonly judgement: IAutoMovieJudgement;
  readonly errors: readonly AutoMovieKinematicsStepPlaying.IFinding[];
}
