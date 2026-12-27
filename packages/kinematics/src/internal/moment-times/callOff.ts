import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
} from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IMomentGround } from "./IMomentGround";
import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentSolution } from "./IMomentSolution";
import { idleMoments } from "./idleMoments";
import { isSameStatement } from "./isSameStatement";
import { keepPast } from "./keepPast";

/**
 * The plan after a moment that calls statements off.
 *
 * What is in force ends there, and what waits for that end follows the actual one. What
 * would begin there or later does not happen. The end of what is in force keeps none of
 * its other durations, and no limit of that movement asks for anything after it. An instant
 * that only such statements name still has its second, but the staging may end before it.
 *
 * @param ground What the staging says, by `prepareGround`.
 */
export function callOff(
  props: AutoMovieKinematicsMomentTimes.IProps,
  ground: IMomentGround,
  plan: IMomentPlan,
  solution: IMomentSolution,
  cut: number,
): IMomentPlan {
  const { moments, durations, tolerance }: AutoMovieKinematicsMomentTimes.IProps = props;
  const second: number = solution.seconds[cut];
  const kept: IMomentPlan = keepPast(plan, solution, second);
  const seconds: (number | null)[] = [...kept.seconds];
  const never: Set<number> = new Set(kept.never);
  const left: Set<number> = new Set(kept.left);
  const inner: Set<number> = new Set(kept.inner);
  const passed = (moment: number): boolean => solution.seconds[moment] <=
    second;
  for (
    const { from, to } of
    kept.cuts.filter(({ moment }): boolean => moment === cut)
  ) {
    const isOf = (
      { statement }: IAutoMovieResolvedDuration | IAutoMovieResolvedMoment,
    ): boolean =>
      isSameStatement(statement, moments[to].statement);
    if (!(solution.seconds[from] < second - tolerance)) {
      for (const moment of [from, to]) {
        never.add(moment);
        seconds[moment] = null;
      }
      durations.forEach(
        (duration: IAutoMovieResolvedDuration, index: number): void => {
          if (isOf(duration)) left.add(index);
        },
      );
      continue;
    }
    if (passed(to)) continue;
    seconds[to] = second;
    durations.forEach((
      duration: IAutoMovieResolvedDuration,
      index: number,
    ): void => {
      const back: boolean = duration.from === to && passed(duration.to);
      const limited: boolean = duration.limit !== null && isOf(duration) && !passed(duration.to);
      if (duration.to === to || back || limited) left.add(index);
    });
    moments.forEach((moment: IAutoMovieResolvedMoment, index: number): void => {
      if (index !== to && isOf(moment) && !passed(index)) inner.add(index);
    });
  }
  const cuts: readonly AutoMovieKinematicsMomentTimes.ICut[] = kept.cuts.filter(
    ({ moment }): boolean => moment !== cut,
  );
  const open: ReadonlySet<number> = new Set(
    cuts.map(({ moment }): number => moment),
  );
  for (
    const moment of
    idleMoments(props, ground, seconds, (
    one: number,
  ): boolean => !open.has(one))
  )
    inner.add(moment);
  return { ...kept, seconds, never, left, inner, cuts };
}
