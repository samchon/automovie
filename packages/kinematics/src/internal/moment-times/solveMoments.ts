import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedDuration,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { ICurveWish } from "./ICurveWish";
import type { IMomentAsking } from "./IMomentAsking";
import type { IMomentGround } from "./IMomentGround";
import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentSolution } from "./IMomentSolution";
import { answerTimes } from "./answerTimes";
import { beginPlan } from "./beginPlan";
import { callOff } from "./callOff";
import { endsAny } from "./endsAny";
import { hasPassed } from "./hasPassed";
import { nextCut } from "./nextCut";
import { passEvent } from "./passEvent";
import { prepareAsking } from "./prepareAsking";
import { prepareGround } from "./prepareGround";
import { solveCurves } from "./solveCurves";

/**
 * Seconds for all moments, from one plan to the next.
 *
 * The first plan is made as if no event came and nothing were called off. Then what
 * changes it is taken in the order of its seconds: an event before a moment that calls
 * something off at the same second, and of two alike the one with the smaller number.
 * Each change keeps all seconds before it and plans the rest again, and each is taken
 * once, so the plans end.
 *
 * What the last plan had to leave out is told with its seconds. The plan before the first call
 * that ends something in force stands beside it.
 */
export function solveMoments(
  props: AutoMovieKinematicsMomentTimes.IProps,
): IAutoMovieStagingResult<AutoMovieKinematicsMomentTimes.ITimes, AutoMovieKinematicsMomentTimes.ITimes> {
  const events: { readonly moment: number; readonly second: number }[] = props.events
    .flatMap(({ moment, second }) => second === null || hasPassed(props.past, moment) ? [] : [{ moment, second }])
    .sort((a, b): number => a.second === b.second ? a.moment - b.moment : a.second - b.second);
  const curves: readonly ICurveWish[] = props.durations.flatMap(
    (
      { prefers, ...duration }: IAutoMovieResolvedDuration,
      index: number,
    ): readonly ICurveWish[] =>
      prefers === null || typeof prefers === "number" || prefers.type !== "curve"
        ? []
        : [{ ...duration, index, curve: prefers }],
  );
  const ground: IMomentGround = prepareGround(props);
  let plan: IMomentPlan = beginPlan(props, ground);
  let asking: IMomentAsking = prepareAsking(props, ground, plan);
  let solution: IMomentSolution = solveCurves(props, ground, plan, { asking, curves });
  let come: number = 0;
  let before: AutoMovieKinematicsMomentTimes.IBefore | null = null;
  for (;;) {
    const cut: number | null = nextCut(plan.cuts, solution.seconds);
    if (
      come < events.length &&
      (cut === null ||
      events[come]!.second <= solution.seconds[cut]! + props.tolerance)
    ) {
      const { moment, second } = events[come++]!;
      const nextPlan: IMomentPlan = passEvent(plan, solution, moment, second);
      const nextAsking: IMomentAsking = prepareAsking(props, ground, nextPlan);
      solution = solveNext(props, ground, curves, plan, asking, solution, nextPlan, nextAsking);
      plan = nextPlan;
      asking = nextAsking;
    } else if (cut !== null) {
      if (
        before === null &&
        endsAny(plan.cuts, solution.seconds, cut, props.tolerance)
      )
        before = { ...answerTimes(props, plan, solution), moment: cut };
      const nextPlan: IMomentPlan = callOff(props, ground, plan, solution, cut);
      const nextAsking: IMomentAsking = prepareAsking(props, ground, nextPlan);
      if (!isNoOpCut(plan, asking, solution, nextPlan, nextAsking))
        solution = solveNext(props, ground, curves, plan, asking, solution, nextPlan, nextAsking);
      plan = nextPlan;
      asking = nextAsking;
    } else {
      const errors: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [
        ...solution.given.map(({ finding }) => finding),
        ...solution.told,
      ];
      const value: AutoMovieKinematicsMomentTimes.ITimes = {
        ...answerTimes(props, plan, solution),
        before,
      };
      return errors.length === 0
        ? { success: true, value }
        : { success: false, value, errors };
    }
  }
}

/** Whether a call-off left every active bound, status, and known second unchanged. */
function isNoOpCut(
  prevPlan: IMomentPlan,
  prevAsking: IMomentAsking,
  prevSolution: IMomentSolution,
  nextPlan: IMomentPlan,
  nextAsking: IMomentAsking,
): boolean {
  if (
    nextPlan.never.size !== prevPlan.never.size ||
    nextPlan.left.size !== prevPlan.left.size ||
    nextPlan.inner.size !== prevPlan.inner.size ||
    nextPlan.given.length !== prevSolution.given.length
  )
    return false;
  if (
    nextPlan.seconds[1] === null &&
    prevSolution.seconds[1]! < (nextPlan.now ?? 0)
  )
    return false;
  for (let i: number = 0; i < nextPlan.seconds.length; ++i) {
    if (nextAsking.never[i] !== prevAsking.never[i]) return false;
    const nextSec: number | null = nextPlan.seconds[i]!;
    if (nextSec !== null && prevPlan.seconds[i] === null && nextSec !== prevSolution.seconds[i])
      return false;
  }
  for (let d: number = 0; d < nextAsking.asks.length; ++d)
    if (nextAsking.asks[d] !== prevAsking.asks[d]) return false;
  return true;
}

/**
 * Solve the next plan while keeping unaffected open connected components at their
 * already-solved seconds so only components touched by the event or call-off are re-solved.
 */
function solveNext(
  props: AutoMovieKinematicsMomentTimes.IProps,
  ground: IMomentGround,
  curves: readonly ICurveWish[],
  prevPlan: IMomentPlan,
  prevAsking: IMomentAsking,
  prevSolution: IMomentSolution,
  nextPlan: IMomentPlan,
  nextAsking: IMomentAsking,
): IMomentSolution {
  if (nextPlan.now === null || prevSolution.told.length > 0)
    return solveCurves(props, ground, nextPlan, { asking: nextAsking, curves });

  const count: number = props.moments.length;
  const isOpen: Uint8Array = new Uint8Array(count);
  let openCount: number = 0;
  for (let m: number = 0; m < count; ++m) {
    if (nextPlan.seconds[m] === null && !nextAsking.never[m]) {
      isOpen[m] = 1;
      ++openCount;
    }
  }
  if (openCount === 0)
    return solveCurves(props, ground, nextPlan, { asking: nextAsking, curves });

  const adj: number[][] = Array.from({ length: count }, (): number[] => []);
  const link = (a: number, b: number): void => {
    if (a !== b && isOpen[a] === 1 && isOpen[b] === 1) {
      adj[a]!.push(b);
      adj[b]!.push(a);
    }
  };
  const dirty: Uint8Array = new Uint8Array(count);
  const queue: number[] = [];
  const markDirty = (m: number): void => {
    if (isOpen[m] === 1 && dirty[m] === 0) {
      dirty[m] = 1;
      queue.push(m);
    }
  };
  const changed = (m: number): boolean => {
    if (nextAsking.never[m] !== prevAsking.never[m]) return true;
    const nextSec: number | null = nextPlan.seconds[m]!;
    if (nextSec !== null && nextSec !== prevSolution.seconds[m]) return true;
    return false;
  };

  if (isOpen[1] === 1) markDirty(1);
  for (let m: number = 0; m < count; ++m) {
    if (isOpen[m] === 0) continue;
    const moment = props.moments[m]!;
    const prevSec: number = prevSolution.seconds[m]!;
    if (
      moment.shift !== 0 ||
      prevAsking.never[m] ||
      prevSec === Infinity ||
      prevSec < nextPlan.now
    )
      markDirty(m);
    if (moment.between !== null) {
      const { from, to } = moment.between;
      link(m, from);
      link(m, to);
      if (changed(from) || changed(to)) markDirty(m);
    }
  }

  const droppedGiven: Set<number> = new Set();
  if (nextPlan.given.length < prevSolution.given.length) {
    const kept: Set<number> = new Set(nextPlan.given.map(({ duration }) => duration));
    for (const { duration } of prevSolution.given)
      if (duration >= 0 && !kept.has(duration)) droppedGiven.add(duration);
  }

  for (let d: number = 0; d < props.durations.length; ++d) {
    const { from, to, least, most } = props.durations[d]!;
    const active: boolean =
      nextAsking.asks[d]! && !nextPlan.left.has(d) && !nextPlan.late.has(d) && !nextPlan.passed.has(d);
    const wasActive: boolean =
      prevAsking.asks[d]! && !prevPlan.left.has(d) && !prevPlan.late.has(d) && !prevPlan.passed.has(d);
    if (active) link(from, to);
    const rowDirty: boolean =
      active !== wasActive ||
      droppedGiven.has(d) ||
      changed(from) ||
      changed(to) ||
      (active && (
        prevSolution.seconds[to]! - prevSolution.seconds[from]! < least ||
        prevSolution.seconds[to]! - prevSolution.seconds[from]! > most
      ));
    if (rowDirty) {
      markDirty(from);
      markDirty(to);
    }
  }

  for (const { from, curve } of curves) {
    let curveChanged: boolean = changed(from);
    for (const { moment } of curve.keys) {
      link(from, moment);
      if (changed(moment)) curveChanged = true;
    }
    if (curveChanged) {
      markDirty(from);
      for (const { moment } of curve.keys) markDirty(moment);
    }
  }

  for (let head: number = 0; head < queue.length; ++head) {
    const at: number = queue[head]!;
    for (const next of adj[at]!) markDirty(next);
  }

  if (queue.length === openCount)
    return solveCurves(props, ground, nextPlan, { asking: nextAsking, curves });

  const frozenSeconds: (number | null)[] = nextPlan.seconds.slice();
  for (let m: number = 0; m < count; ++m)
    if (isOpen[m] === 1 && dirty[m] === 0) frozenSeconds[m] = prevSolution.seconds[m]!;

  return solveCurves(
    props,
    ground,
    { ...nextPlan, seconds: frozenSeconds },
    { asking: nextAsking, curves },
  );
}
