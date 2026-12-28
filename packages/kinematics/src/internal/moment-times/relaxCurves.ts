import type { IAutoMovieResolvedMoment } from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { ICurveWish } from "./ICurveWish";
import type { IMomentAsking } from "./IMomentAsking";
import type { IMomentGround } from "./IMomentGround";
import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentRow } from "./IMomentRow";
import { classifyRows } from "./classifyRows";
import { curveReader } from "./curveReader";
import { orderMoments } from "./orderMoments";
import { settleSeconds } from "./settleSeconds";

/** Part of the tolerance by which a key may miss without another laying sweep. */
const REST_SHARE = 1 / 8;

/**
 * The seconds of a plan whose wishes follow curves, as if nothing pressed them.
 *
 * Every moment comes as soon as each duration before it has lasted as long as it wants, and a
 * curve is read at the second that its duration begins in the same sweep. So passes that
 * follow each other need one sweep, however many they are. Only keys at moments that the
 * curves themselves move take two more layings, the last one corrected by the first two.
 *
 * No network is solved here. Where bounds press the times, or where the keys still miss, the
 * answer is a place to begin.
 *
 * @param ground What the staging says, by `prepareGround`.
 * @param asking What the plan asks for, by `prepareAsking`.
 * @returns The second of each moment, `Infinity` for one that does not come.
 */
export function relaxCurves(
  props: AutoMovieKinematicsMomentTimes.IProps,
  ground: IMomentGround,
  plan: IMomentPlan,
  asking: IMomentAsking,
  curves: readonly ICurveWish[],
): Float64Array {
  const { moments, tolerance }: AutoMovieKinematicsMomentTimes.IProps = props;
  const { never }: IMomentAsking = asking;
  const rows: readonly IMomentRow[] = classifyRows(props, ground, asking);
  const order: readonly number[] = orderMoments(moments, rows, never);
  const wishes: ReadonlyMap<number, ICurveWish> = new Map(
    curves.map((wish: ICurveWish): [number, ICurveWish] => [wish.index, wish]),
  );
  const [into, out]: readonly (readonly IMomentRow[][])[] = [
    moments.map((): IMomentRow[] => []),
    moments.map((): IMomentRow[] => []),
  ];
  for (const row of rows) {
    into[row.to].push(row);
    if (row.most < Infinity) out[row.from].push(row);
  }
  const start: Float64Array = Float64Array.from(
    moments,
    (_, moment: number): number =>
      never[moment] ? Infinity : (plan.seconds[moment] ?? plan.now ?? 0),
  );
  const keys: readonly number[] = [...new Set(curves.flatMap((
    { curve }: ICurveWish,
  ): number[] => curve.keys.map((
    { moment },
  ): number => moment)))]
    .filter((moment: number): boolean => !never[moment] && plan.seconds[moment] === null);
  return settleSeconds(start, keys, tolerance * REST_SHARE, tolerance, (seconds: Float64Array) => {
    const laid: Float64Array = lay(curveReader(plan, seconds));
    return { seconds: laid, answer: laid };
  }).answer;

  /** One laying: the first sweep lays the durations one behind the other, the second waits for what the bounds ask. */
  function lay(read: ReturnType<typeof curveReader>): Float64Array {
    const laid: Float64Array = start.slice();
    sweep(laid, read, false);
    sweep(laid, read, true);
    return laid;
  }

  /** Bring each open moment behind all that it waits for. */
  function sweep(
    at: Float64Array,
    read: ReturnType<typeof curveReader>,
    isBounded: boolean,
  ): void {
    for (const moment of order) {
      if (never[moment] || plan.seconds[moment] !== null) continue;
      const between: IAutoMovieResolvedMoment.IBetween | null = moments[moment].between;
      let second: number = between === null
        ? at[moment]
        : (1 - between.share) * at[between.from] + between.share * at[between.to];
      if (between === null) {
        for (const row of into[moment])
          second =
          Math.max(second, at[row.from] + lengthOf(row, at[row.from], read));
        if (isBounded)
          for (const { to, most } of out[moment])
          second =
          Math.max(second, at[to] - most);
      }
      at[moment] = second;
    }
  }

  /** Seconds that a duration lasts when nothing presses it. */
  function lengthOf(
    { duration, least, most, target }: IMomentRow,
    begin: number,
    read: ReturnType<typeof curveReader>,
  ): number {
    const wish: ICurveWish | undefined = wishes.get(duration);
    const value: number | null = wish === undefined ? null : read(wish, begin);
    return value === null ? target : Math.min(most, Math.max(least, value));
  }
}
