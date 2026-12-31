import type {
  IAutoMovieResolvedStatement,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { sidesOf } from "../frame-moving/sidesOf";
import { bodyOfBoth } from "../frame-owners/bodyOfBoth";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPassState } from "../leg-solving/IPassState";
import type { IRetiming } from "../leg-solving/IRetiming";
import type { ITimed } from "../leg-solving/ITimed";
import type { IAskedDuration } from "../schedule-setting/IAskedDuration";
import { isSameSeconds } from "../schedule-setting/isSameSeconds";
import { listFound } from "../schedule-setting/listFound";
import { markFound } from "../schedule-setting/markFound";
import { meetGap } from "./meetGap";
import { meetTarget } from "./meetTarget";

/**
 * Give the contacts to which a step goes the second at which their target can be met.
 *
 * It stands before the first pose of the step, when every target of it is finished. Two frames of two
 * bodies meet where the ways of both lead. Any other contact comes when its gap is covered.
 *
 * A target whose movement is finished does not change with the new second, so one round finds it.
 * Where both go there in one step each of them moves the other, and a second round follows.
 * What changes then is told and asked for no more.
 *
 * @param solve Sets the times for a state.
 */
export function meetContacts(
  timed: ITimed,
  state: IPassState,
  step: number,
  movement: Pick<IMovement, "pieces">,
  solve: (state: IPassState) => IAutoMovieStagingResult<ITimed>,
): IRetiming {
  const { staging, reads, schedule, steps } = timed;
  const { seconds } = schedule;
  const { time: tolerance } = staging.staging.tolerance;
  const inStep: ReadonlySet<number> = new Set(
    steps[step]!.stretches.map(({ body }) => body),
  );
  const found: readonly IAskedDuration[] = listFound(state);
  const counts: Map<string, number> = new Map(state.counts);
  const asked: IAskedDuration[] = [];
  const wanted: AutoMovieKinematicsMomentTimes.IWanted[] = [...state.wanted];
  const rounds: IAutoMovieStagingReportRound[] = [];
  for (const contact of timed.open) {
    const { statement } = contact;
    const resolved: IAutoMovieResolvedStatement = staging.statements[statement]!;
    const [a, b] = sidesOf(staging, resolved);
    if (a === undefined || b === undefined) continue;
    const framed: ReturnType<typeof meetTarget> =
      bodyOfBoth(a, b) === null
        ? meetTarget(timed, movement, step, contact, found)
        : { success: true, value: null };
    const answer: typeof framed = framed.success && framed.value === null
      ? meetGap(timed, movement, step, contact, found)
      : framed;
    if (!answer.success)
      answer.errors.forEach((finding) => timed.passes.tell(finding));
    if (
      answer.value === null ||
      (!answer.success && answer.errors.some(({ kind }) => kind === "undecided"))
    )
      continue;
    const { from, to, least } = answer.value.bound;
    const missing: number = least - (seconds[to]! - seconds[from]!);
    // A reach starts with the time for its reference distance. The meeting can be closer.
    const duration: number = staging.durations.findIndex(
      (one) => one.to === to &&
        seconds[one.from] === seconds[from] &&
        one.prefers !== null &&
        typeof one.prefers !== "number" &&
        one.prefers.type === "reach",
    );
    if (missing <= tolerance && (duration === -1 ||
      missing >= -tolerance))
      continue;
    const goers: readonly number[] = [...new Set(reads.statements[statement]!.may.map((
      { body },
    ) => body))].filter(
      (body) => inStep.has(body),
    );
    const key: string = `meeting/${statement}`;
    const done: number = counts.get(key) ?? 0;
    if (done < Math.min(2, goers.length)) {
      asked.push(answer.value);
      if (duration !== -1) {
        const index: number = wanted.findIndex(
          (one) => one.duration === duration,
        );
        const wish: AutoMovieKinematicsMomentTimes.IWanted = {
          duration,
          seconds: least,
        };
        if (index === -1) wanted.push(wish);
        else wanted[index] = wish;
      }
      counts.set(key, done + 1);
      continue;
    }
    rounds.push({
      work: "meeting",
      bodies: goers.map((body) => staging.bodies[body]!.id),
      interval: { start: seconds[from]!, end: seconds[to]! },
      rounds: done,
      remains: { value: missing, unit: "s" },
    });
  }
  if (asked.length === 0) return { next: null, rounds };

  const next: IPassState = {
    ...state,
    counts,
    wanted,
    durations: [...state.durations, ...markFound(state, asked)],
  };
  const times: IAutoMovieStagingResult<ITimed> = solve(next);
  // A stated second that forbids the meeting is kept, and the check tells by how much it is missed.
  if (
    !times.success ||
    isSameSeconds(seconds, times.value.schedule.seconds, tolerance)
  )
    return { next: null, rounds };
  return {
    next: { type: "again", timed: times.value, state: next },
    rounds: [],
  };
}
