import type {
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IFoundTouch } from "./IFoundTouch";
import type { ILegAsked } from "./ILegAsked";
import type { ILegPlayed } from "./ILegPlayed";
import type { ILegRead } from "./ILegRead";
import type { ILooseRun } from "./ILooseRun";
import type { IPassState } from "./IPassState";
import type { IPasses } from "./IPasses";
import type { IRetimed } from "./IRetimed";
import type { ITimed } from "./ITimed";
import type { IWay } from "./IWay";
import { TOUCHES_OF_BODY } from "./TOUCHES_OF_BODY";
import { countTouches } from "./countTouches";
import { findTouches } from "./findTouches";
import { findingsOf } from "./findingsOf";
import { finishedSeconds } from "./finishedSeconds";
import { keepTouches } from "./keepTouches";
import { layTouches } from "./layTouches";
import { layWays } from "./layWays";
import { playSteps } from "./playSteps";
import { setTimes } from "./setTimes";
import { silenceReading } from "./silenceReading";
import { withoutTouches } from "./withoutTouches";
import { writeMovement } from "./writeMovement";

/**
 * Play a staging from the begin of a leg to its end, as if nothing undecided came.
 *
 * Each body that begins in the leg goes on from the place and the speed to which the finished movement
 * has led it. The movement is worked out again only where a distance or a limit of a rig asks for
 * other times, a counted number of times. What a round that was done again has told is gone with it. A
 * path of which no way could be laid is told and left out, and everything else is played.
 *
 * Bodies can meet in it without a statement of when. That is known only from the finished movement, so
 * the leg is played again with the touches that it has shown, one round for each. A touch that its round
 * has moved is told and not chased.
 */
export function playLeg(asked: ILegAsked): IAutoMovieStagingResult<ILegPlayed> {
  const { leg } = asked;
  let told: ILegPlayed.IRemark[] = [];
  const tell: IPasses["tell"] = (finding, second) => {
    told.push({ finding, second: second ?? null });
  };
  const passes: IPasses = { ...asked.passes, tell };
  const found: ReturnType<typeof layWays> = layWays({
    passes,
    staging: asked.staging,
    reads: asked.reads,
  });
  findingsOf(found).forEach((finding) => passes.tell(finding));
  const ways: readonly IWay[] = found.value;
  const { staging, reads }: ILegRead = silenceReading(
    passes,
    asked,
    new Set(
      asked.staging.statements.flatMap(({ statement }, number) =>
        statement.type === "path" &&
        statement.course.type !== "rate" &&
        !ways.some((way) => way.statement === number)
          ? [number]
          : [],
      ),
    ),
  );
  const laid: readonly ILegPlayed.IRemark[] = told;

  /** Set the times. What the steps tell afterwards is kept with its second, beside what the plan has told. */
  const solve = (state: IPassState): IAutoMovieStagingResult<ITimed> => {
    const touched: ReturnType<typeof layTouches> = layTouches({
      passes,
      staging,
      reads,
      leg,
      touches: state.touches ?? [],
    });
    if (!touched.success) return touched;
    const { touches, ...rest } = touched.value;
    const timed: IAutoMovieStagingResult<ITimed> = setTimes({
      passes,
      ...rest,
      ways,
      state,
    });
    return timed.success
      ? {
          success: true,
          value: {
            ...timed.value,
            touches,
            ...(asked.rigs === undefined ? {} : { rigs: asked.rigs }),
            passes: { ...timed.value.passes, tell },
          },
        }
      : timed;
  };

  /** Set the times of another state without the touches that these times lead elsewhere. */
  const renew = (
    before: ITimed,
    next: IPassState,
  ): IAutoMovieStagingResult<Omit<IRetimed, "type">> => {
    let state: IPassState = next;
    // Each turn leaves out a touch or the end of one, so there are no more of them than of these.
    for (;;) {
      const timed: IAutoMovieStagingResult<ITimed> = solve(state);
      if (!timed.success) return timed;
      const known: readonly IFoundTouch[] = state.touches ?? [];
      const touches: readonly IFoundTouch[] = keepTouches({
        touches: known,
        before: before.schedule.seconds,
        after: timed.value.schedule.seconds,
        count: staging.moments.length,
        tolerance: staging.staging.tolerance.time,
      });
      if (touches === known)
        return { success: true, value: { timed: timed.value, state } };
      const left: ReadonlySet<IFoundTouch["a"]> = new Set(
        touches.map(({ a }) => a),
      );
      state = {
        ...withoutTouches(state, staging),
        touches,
        counts: countTouches(
          state.counts,
          known.filter(({ a }) => !left.has(a)),
          -1,
        ),
      };
    }
  };

  let state: IPassState = asked.state;
  const first: IAutoMovieStagingResult<ITimed> = solve(state);
  if (!first.success) return first;
  let timed: ITimed = first.value;
  for (;;) {
    told = [];
    const one: ReturnType<typeof playSteps> = playSteps(
      timed,
      state,
      solve,
      asked,
    );
    if (one.type !== "played") {
      const next: IPassState = one.state;
      if ((next.touches ?? []).length === 0) ({ timed, state } = one);
      else {
        // Other seconds are another movement, whose touches count anew. Such rounds are counted themselves.
        const renewed: ReturnType<typeof renew> = renew(timed, {
          ...next,
          counts: new Map([...next.counts].filter(([kind]) => kind !== TOUCHES)),
        });
        if (!renewed.success) return renewed;
        ({ timed, state } = renewed.value);
      }
      continue;
    }
    const { distances, ...played } = one;
    const runs: readonly ILooseRun[] = played.loose.flatMap(
      (course) => course.runs,
    );
    const met: ReturnType<typeof findTouches> = findTouches(played.timed, {
      pieces: played.movement.pieces,
      measured: distances.measured,
      touches: state.touches ?? [],
      counts: state.counts,
      begin: leg.second,
      ends: () => {
        const end: number = asked.ends(played);
        return finishedSeconds(played.timed, played.loose, played.done).map(
          (second) => Math.min(second, end),
        );
      },
      write: () => writeMovement(played.timed, played.movement, { name: null, loose: runs }).value,
    });
    const rounds: number = state.counts.get(TOUCHES) ?? 0;
    const isEnded: boolean = rounds >=
      TOUCHES_OF_BODY * staging.bodies.length;
    if (met.next !== null && !isEnded) {
      const next: ReturnType<typeof renew> = renew(timed, {
        ...withoutTouches(state, staging),
        touches: met.next.touches,
        counts: new Map([...met.next.counts, [TOUCHES, rounds + 1]]),
      });
      if (!next.success) return next;
      ({ timed, state } = next.value);
      continue;
    }
    const open: readonly IAutoMovieStagingReportRound[] = [
      ...met.open,
      ...met.fresh,
    ].map(
      ({ touch: { a, b, second }, remains }) => ({
        work: "meeting",
        bodies: [...new Set([a, b].map(({ body }) => staging.bodies[body]!.id))],
        interval: { start: second, end: second },
        rounds,
        remains,
      }),
    );
    return {
      success: true,
      value: {
        timed: played.timed,
        state,
        played: open.length === 0
          ? played
          : { ...played, rounds: [...played.rounds, ...open] },
        measured: distances.measured,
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
}

/** What the rounds are counted by that play the leg again with other touches. */
const TOUCHES: string = "touches";
