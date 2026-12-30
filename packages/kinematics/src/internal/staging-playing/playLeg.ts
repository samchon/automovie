import type {
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsFindingPlacing } from "../../services/AutoMovieKinematicsFindingPlacing";
import type { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import { AutoMovieKinematicsMovementWriting } from "../../services/AutoMovieKinematicsMovementWriting";
import { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
import { AutoMovieKinematicsStagingOpening } from "../../services/AutoMovieKinematicsStagingOpening";
import { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { AutoMovieKinematicsTimeSetting } from "../../services/AutoMovieKinematicsTimeSetting";
import { AutoMovieKinematicsTouchFinding } from "../../services/AutoMovieKinematicsTouchFinding";
import { AutoMovieKinematicsWayLaying } from "../../services/AutoMovieKinematicsWayLaying";
import { solidGroups } from "../movement-plan/solidGroups";
import { silenceStatements } from "../staging-opening/silenceStatements";
import type { ILegPlayed } from "./ILegPlayed";
import type { IPlayedStaging } from "./IPlayedStaging";
import { finishedSeconds } from "./finishedSeconds";
import { keepDemandedBase } from "./keepDemandedBase";
import type { resolveDemand } from "./resolveDemand";
import { canOmitWays, unreadWays } from "./unreadWays";

/**
 * Play a staging from the begin of a leg to its end, as if nothing undecided came.
 *
 * Each body that begins in the leg goes on from the place and the speed to which the finished movement
 * has led it. The movement is worked out again only where a distance or a limit of a rig asks for
 * other times, a counted number of times. What a round that was done again has told is gone with it. A
 * path of which no way could be laid is told and left out, and everything else is played.
 *
 * Bodies can meet in it without a statement of when. That is known only from the finished movement. Where
 * they meet on the way, the leg ends there, and the next one goes on with the touch. Otherwise the leg
 * is played again with the touches that it has shown, one round for each. A touch that its round has
 * moved is told and not chased.
 *
 * @param seen The looks of each play of the leg in another edition. What both see alike at one place is not tested
 *   again.
 */
export function playLeg(
  asked: AutoMovieKinematicsStepPlaying.ILegAsked,
  seen: readonly AutoMovieKinematicsStepPlaying.IHistory[] = [],
  previous: IPlayedStaging | null = null,
  trace?: resolveDemand.IResolved["trace"],
  selectWays: boolean = true,
): IAutoMovieStagingResult<ILegPlayed> {
  const { leg } = asked;
  let told: ILegPlayed.IRemark[] = [];
  const tell: AutoMovieKinematicsStepPlaying.IPasses["tell"] = (
    finding,
    second,
  ) => {
    told.push({ finding, second: second ?? null });
  };
  const passes: AutoMovieKinematicsStepPlaying.IPasses = {
    ...asked.passes,
    cutPhases: AutoMovieKinematicsPhaseCut.bind(asked.passes.cutPhases),
    tell,
  };
  const omitted = selectWays && asked.demand ? unreadWays(asked) : undefined;
  const found: ReturnType<typeof AutoMovieKinematicsWayLaying.lay> = AutoMovieKinematicsWayLaying.lay(
    {
      passes,
      staging: omitted?.size ? silenceStatements(asked.staging, omitted) : asked.staging,
      reads: asked.reads,
      demand: asked.demand,
    },
  );
  AutoMovieKinematicsFindingPlacing.read(found).forEach((finding) =>
    passes.tell(finding),
  );
  const ways: readonly AutoMovieKinematicsWayLaying.IWay[] = found.value;
  const statedWays = new Set(ways.map((way) => way.statement));
  // Only the laying pass omits these rows. The clock, events, reporting
  // and subsequent editions still see each path at its original address.
  if (omitted) for (const index of omitted) statedWays.add(index);
  const silent = new Set<number>();
  for (const [index, { statement }] of asked.staging.statements.entries())
    if (statement.type === "path" && statement.course.type !== "rate" && !statedWays.has(index))
      silent.add(index);
  const reading: AutoMovieKinematicsStepPlaying.ILegRead = AutoMovieKinematicsStagingOpening.silence(
    passes,
    asked,
    silent,
  );
  const { staging } = reading;
  const laid: readonly ILegPlayed.IRemark[] = told;

  /** Set the times. What the steps tell afterwards is kept with its second, beside what the plan has told. */
  const solve = (
    state: AutoMovieKinematicsStepPlaying.IPassState,
  ): IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.ITimed> => {
    const touched: ReturnType<typeof AutoMovieKinematicsTouchFinding.lay> = AutoMovieKinematicsTouchFinding.lay(
      {
        passes,
        ...reading,
        leg,
        touches: state.touches ?? [],
      },
    );
    if (!touched.success) return touched;
    const { touches, ...rest } = touched.value;
    const timed: IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.ITimed> = AutoMovieKinematicsTimeSetting.set(
      {
        passes,
        ...rest,
        ways,
        state,
        ...(asked.ridingSupports?.length
          ? { ridingSupports: asked.ridingSupports }
          : {}),
      },
    );
    // Moment numbers alone cannot exclude a meeting. Revisit the closure
    // after each clock change, before any selected step is played.
    const groups = timed.success && trace && asked.demand && !asked.ridingSupports?.length &&
      !touches?.length && !staging.choices.length && !staging.cycles.length &&
      staging.staging.clearance !== null && timed.value.staging.bodies === staging.bodies
      ? solidGroups(staging, timed.value.schedule.seconds) : undefined;
    const refined = groups && groups.length > 1
      ? trace!(staging, reading.reads, groups) : null;
    return timed.success
      ? {
          success: true,
          value: {
            ...timed.value,
            touches,
            ...(refined && { demand: refined }),
            ...(omitted?.size && { unreadWays: omitted }),
            ...(asked.rigs === undefined ? {} : { rigs: asked.rigs }),
            passes: { ...timed.value.passes, tell },
          },
        }
      : timed;
  };

  /**
   * Set the times of another state without the touches that these times lead elsewhere.
   *
   * When `initial` is supplied from a retiming step that already solved the same
   * durations, limits, wanted bounds and touches, test its schedule directly and
   * re-solve only if a touch is actually dropped or truncated.
   */
  const renew = (
    before: AutoMovieKinematicsStepPlaying.ITimed,
    next: AutoMovieKinematicsStepPlaying.IPassState,
    initial?: AutoMovieKinematicsStepPlaying.ITimed,
  ): IAutoMovieStagingResult<Omit<AutoMovieKinematicsStepPlaying.IRetimed, "type">> => {
    let state: AutoMovieKinematicsStepPlaying.IPassState = next;
    let current: AutoMovieKinematicsStepPlaying.ITimed | undefined = initial;
    // Each turn leaves out a touch or the end of one, so there are no more of them than of these.
    for (;;) {
      let resolved: AutoMovieKinematicsStepPlaying.ITimed;
      if (current !== undefined) {
        resolved = current;
        current = undefined;
      } else {
        const solved: IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.ITimed> = solve(
          state,
        );
        if (!solved.success) return solved;
        resolved = solved.value;
      }
      const known: readonly AutoMovieKinematicsTouchFinding.IFoundTouch[] = state.touches ??
        [];
      const touches: readonly AutoMovieKinematicsTouchFinding.IFoundTouch[] = AutoMovieKinematicsTouchFinding.keep(
        {
          touches: known,
          before: before.schedule.seconds,
          after: resolved.schedule.seconds,
          count: staging.moments.length,
          tolerance: staging.staging.tolerance.time,
        },
      );
      if (touches === known)
        return { success: true, value: { timed: resolved, state } };
      const left: ReadonlySet<AutoMovieKinematicsTouchFinding.IFoundTouch["a"]> = new Set(
        touches.map(({ a }) => a),
      );
      state = {
        ...AutoMovieKinematicsTouchFinding.drop(state, staging),
        touches,
        counts: AutoMovieKinematicsTouchFinding.count(
          state.counts,
          known.filter(({ a }) => !left.has(a)),
          -1,
        ),
      };
    }
  };

  let state: AutoMovieKinematicsStepPlaying.IPassState = asked.state;
  const first: IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.ITimed> = solve(
    state,
  );
  // A collapsed or unrepresentable clock can itself produce a path
  // finding. Return to the owner before opening or playing any leg.
  if (omitted?.size && (!first.success || told.length || first.value.told.length ||
    !canOmitWays(omitted, first.value)))
    return playLeg(asked, seen, previous, trace, false);
  if (!first.success) return first;
  let timed: AutoMovieKinematicsStepPlaying.ITimed = first.value;
  if (previous && asked.demand && leg.second === -Infinity && !told.length && !timed.told.length) {
    const kept = keepDemandedBase(timed, previous);
    if (kept) {
      asked.open(timed);
      return {
        success: true,
        value: {
          timed, state, met: null, played: kept.played, measured: [], looks: [], loose: [],
          done: new Set(timed.steps.keys()), told: [], written: previous.motion,
        },
      };
    }
  }
  // What a play has seen before it was given up. The next one tests again only what is otherwise there.
  let looked: AutoMovieKinematicsStepPlaying.ILooked | null = null;
  const looks: AutoMovieKinematicsStepPlaying.IHistory[] = [];
  for (;;) {
    told = [];
    const before: AutoMovieKinematicsStepPlaying.IHistory | undefined = seen[looks.length];
    const replay: NonNullable<AutoMovieKinematicsStepPlaying.ITimed["replay"]> = {
      now: { targets: [], spans: [], folds: [] },
      ...(before && { before: before.solved }),
    };
    const one: ReturnType<typeof AutoMovieKinematicsStepPlaying.play> = AutoMovieKinematicsStepPlaying.play(
      { ...timed, replay },
      state,
      solve,
      asked,
      looked,
      before?.looks,
      before?.clearances,
    );
    // The timed result can outlive the request. Never keep a chain of editions or its readers.
    delete replay.before;
    delete replay.current;
    delete replay.ground;
    delete replay.comparison;
    delete replay.poses;
    delete replay.clock;
    const clearances =
      one.type === "played" && one.clearances.size > 0
        ? one.clearances
        : undefined;
    looks.push({
      looks: one.looks ?? new Map(),
      solved: replay.now,
      ...(clearances !== undefined && { clearances }),
    });
    if (one.type !== "played") {
      const next: AutoMovieKinematicsStepPlaying.IPassState = one.state;
      looked = one.looked ?? null;
      if ((next.touches ?? []).length === 0) ({ timed, state } = one);
      else {
        // Other seconds are another movement, whose touches count anew. Such rounds are counted themselves.
        // `one.timed` was already solved for `next`'s durations/limits/wanted/touches (`setTimes` does not read `counts`).
        const renewed: ReturnType<typeof renew> = renew(
          timed,
          {
            ...next,
            counts: new Map(
              [...next.counts].filter(([kind]) => kind !== TOUCHES),
            ),
          },
          one.timed,
        );
        if (!renewed.success) return renewed;
        ({ timed, state } = renewed.value);
      }
      continue;
    }
    const { distances, looked: last, looks: _looks, ...played } = one;
    looked = last;
    const runs: readonly AutoMovieKinematicsLooseStopping.ILooseRun[] = played.loose.flatMap(
      (course) => course.runs,
    );
    const rounds: number = state.counts.get(TOUCHES) ?? 0;
    const isEnded: boolean = rounds >=
      AutoMovieKinematicsTouchFinding.ROUNDS_OF_BODY * staging.bodies.length;
    const met: ReturnType<typeof AutoMovieKinematicsTouchFinding.find> = AutoMovieKinematicsTouchFinding.find(played.timed, {
      exhausted: isEnded,
      pieces: played.movement.pieces,
      measured: distances.measured,
      touches: state.touches ?? [],
      counts: state.counts,
      begin: leg.second,
      ends: () => {
        // The steps have moved the tracks since, and the end hangs on them as it did behind the last step.
        const finished = finishedSeconds(played.timed, played.loose, played.done);
        const end: number = asked.ends(
          played.timed.tracks === played.tracks
            ? played
            : { ...played, timed: { ...played.timed, tracks: played.tracks } },
          finished,
        );
        return finished.map(
          (second) => Math.min(second, end),
        );
      },
      write: () => AutoMovieKinematicsMovementWriting.write(played.timed, played.movement, { name: null, loose: runs }).value,
    });
    const cut: number | null = met.next === null
      ? null
      : cutOf(state.touches ?? [], met.next.touches);
    if (met.next !== null && cut === null) {
      const next: ReturnType<typeof renew> = renew(timed, {
        ...AutoMovieKinematicsTouchFinding.drop(state, staging),
        touches: met.next.touches,
        counts: new Map([...met.next.counts, [TOUCHES, rounds + 1]]),
      });
      if (!next.success) return next;
      ({ timed, state } = next.value);
      continue;
    }
    const open: readonly IAutoMovieStagingReportRound[] = [
      ...met.open,
      ...(cut === null ? met.fresh : []),
    ].map(
      ({ touch: { a, b, second }, at = second, remains }) => ({
        work: "meeting",
        bodies: [...new Set([a, b].map(({ body }) => staging.bodies[body]!.id))],
        interval: { start: at, end: at },
        rounds,
        remains,
      }),
    );
    return {
      success: true,
      value: {
        timed: played.timed,
        state: cut === null ? state : {
          ...state,
          touches: met.next!.touches,
          // The next leg finds its touches anew, so of the rounds only their number goes on.
          counts: new Map([[TOUCHES, rounds + 1]]),
        },
        met: cut,
        played: open.length === 0
          ? played
          : { ...played, rounds: [...played.rounds, ...open] },
        measured: distances.measured,
        looks,
        loose: played.loose,
        done: played.done,
        told: [
          ...laid,
          ...told,
          ...played.timed.told.map((finding) => ({ finding, second: null })),
        ],
      },
    };
  }

  /**
   * The second at which the next leg goes on with the touches that were found, or `null` when this one
   * has to be played again with them.
   *
   * What lies before the first of them knows nothing of it and stays. Only one that comes on the way can
   * end a leg. For one at the moment of a goal the bodies get ready before it, and one at the
   * begin has nothing before it. Where a known touch ends otherwise, the leg is played again too.
   */
  function cutOf(
    known: readonly AutoMovieKinematicsTouchFinding.IFoundTouch[],
    next: readonly AutoMovieKinematicsTouchFinding.IFoundTouch[],
  ): number | null {
    const before: ReadonlySet<AutoMovieKinematicsTouchFinding.IFoundTouch> = new Set(
      known,
    );
    const places: ReadonlySet<AutoMovieKinematicsTouchFinding.IFoundTouch["a"]> = new Set(
      known.map(({ a }) => a),
    );
    const fresh: readonly AutoMovieKinematicsTouchFinding.IFoundTouch[] = next.filter(
      (touch) => !before.has(touch),
    );
    const second: number = Math.min(...fresh.map((touch) => touch.second));
    return fresh.some(({ a, moment }) => moment !== null || places.has(a)) ||
      second <= Math.max(leg.second, timed.schedule.seconds[0]!) + staging.staging.tolerance.time
      ? null
      : second;
  }
}

/** What the rounds are counted by that play the leg again with other touches. */
const TOUCHES: string = "touches";
