import type { IAutoMovieResolvedMoment } from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { ICurveWish } from "./ICurveWish";
import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentRow } from "./IMomentRow";
import { askingRows } from "./askingRows";
import { curveReader } from "./curveReader";
import { neverMoments } from "./neverMoments";
import { orderMoments } from "./orderMoments";
import { settleSeconds } from "./settleSeconds";

/**
 * The seconds of a plan whose wishes follow curves, as if nothing pressed them.
 *
 * Every moment comes as soon as each duration before it has lasted as long as it wants, and a
 * curve is read at the second that its duration begins in the same sweep. So passes that
 * follow each other need one sweep, however many they are. Only keys at moments that the
 * curves themselves move are searched, one laying for each try.
 *
 * No network is solved here. Where bounds press the times, or where the keys find no rest,
 * the answer is a place to begin.
 *
 * @param rest Seconds by which a key may miss.
 * @returns The second of each moment, not a number for one that does not come.
 */
export function relaxCurves(
  props: AutoMovieKinematicsMomentTimes.IProps,
  plan: IMomentPlan,
  curves: readonly ICurveWish[],
  rest: number,
): Float64Array {
  const { moments }: AutoMovieKinematicsMomentTimes.IProps = props;
  const never: readonly boolean[] = neverMoments(props, plan);
  const rows: readonly IMomentRow[] = askingRows(props, plan, never);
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
      never[moment] ? Number.NaN : (plan.seconds[moment] ?? plan.now ?? 0),
  );
  const keys: readonly number[] = [...new Set(curves.flatMap((
    { curve }: ICurveWish,
  ): number[] => curve.keys.map((
    { moment },
  ): number => moment)))]
    .filter((moment: number): boolean => !never[moment] && plan.seconds[moment] === null);
  return settleSeconds(start, keys, rest, (seconds: Float64Array) => {
    const laid: Float64Array = lay(curveReader(plan, seconds));
    return { seconds: laid, answer: laid };
  }).answer;

  /** One laying: the first sweep lays the durations one behind the other, the others wait for what the bounds ask. */
  function lay(read: ReturnType<typeof curveReader>): Float64Array {
    const laid: Float64Array = start.slice();
    sweep(laid, read, false);
    const waited: Float64Array = laid.slice();
    for (let count: number = 0; count < SWEEPS; ++count)
      if (!sweep(waited, read, true)) return waited;
    return laid;
  }

  /** Bring each open moment behind all that it waits for, and tell whether one moved. */
  function sweep(
    at: Float64Array,
    read: ReturnType<typeof curveReader>,
    isBounded: boolean,
  ): boolean {
    let isMoved: boolean = false;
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
      if (Math.abs(second - at[moment]) > rest) isMoved = true;
      at[moment] = second;
    }
    return isMoved;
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

/** Sweeps after which bounds count as pressing each other. */
const SWEEPS = 8;
