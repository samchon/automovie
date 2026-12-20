import type {
  IAutoMovieGaitTable as Table,
  IAutoMovieMotionCycle as Cycle,
  IAutoMovieMotionLegged as Legged,
  IAutoMovieMotionLeggedTimingBinding as Timing,
} from "@automovie/interface";

import type { IRoute } from "./IRoute";
import type { IStrideClock } from "./IStrideClock";
import { prepareRoute } from "./prepareRoute";

// Cheetah-Software c71c5a13 convexMPC/Gait.cpp:39-57,75-98.
// The authored Hildebrand offsets and stance durations replace integer
// controller ticks. Preserve one clock across every limb and publication.
export function prepareStrideClock(
  source: Timing.ICourse, tempo: number | undefined, withers?: number,
  companion?: IStrideClock["companion"],
): IStrideClock | null {
  const { table, trajectory } = source;
  if (source.cues?.length || source.transition || (source.seed !== undefined && tempo === undefined) ||
      table.order.length !== 1 || !table.limbs.length || !(table.reference > 0) ||
      !(Math.abs(tempo ?? 0) <= 1)) return null;
  const scale: number = table.scaling === "absolute" ? 1 : Math.sqrt(withers! / table.reference);
  const route: IRoute | null = prepareRoute(trajectory);
  if (!route || !(scale > 0 && scale <= Number.MAX_VALUE) || route.legs.some((leg, i) =>
    leg.reverse || leg.grade || leg.profile.type !== "profile" ||
    (i && route.legs[i - 1]!.end !== leg.start))) return null;
  const name: string = table.order[0]!;
  const gait = table.gaits[name];
  if (!gait || !Object.hasOwn(table.gaits, name)) return null;
  const rows = gait.rows;
  if (!rows.length) return null;
  // At heel a slower leader shortens the distance between footfalls.
  // Keep the slowest measured cadence and the actual route speed.
  const stopping = rows.length > 1 && route.legs.some(({ profile }) =>
    profile.type === "profile" && profile.brake > 0 && profile.final === 0);
  const speed = Math.max(companion || stopping ? rows[0]!.speed : 0, trajectory.cruise / scale);
  if (rows.some((row, i) => !(row.speed > 0 && (!i || row.speed > rows[i - 1]!.speed) &&
    row.stride > row.deviation && row.deviation >= 0 && row.stance > 0 && row.stance < row.stride))) return null;
  const high: number = rows.findIndex((r) => r.speed >= speed);
  if (high < 0 || speed < rows[0]!.speed) return null;
  const b = rows[high]!;
  const a = speed === b.speed ? b : rows[high - 1]!;
  const u: number = a === b ? 0 : (speed - a.speed) / (b.speed - a.speed);
  function interpolate(left: number, right: number): number {
    return ((1 - u) * left + u * right) * scale;
  }
  const period: number = interpolate(a.stride, b.stride) + (tempo ?? 0) * interpolate(a.deviation, b.deviation);
  const { start, end } = route;
  const count: number = Math.ceil((end - start) / period);
  if (!(period > 0 && start + period > start && count > 0 && count * table.limbs.length * 3 < 0x1_0000_0000))
    return null;
  const footfalls: Cycle.IFootfall[] = [];
  const pairs: Legged.IPair[] = [];
  const ids = new Set<string>();
  const sides = new Map<string, Set<string>>();
  for (const { effector, pair, side } of table.limbs) {
    const seen = sides.get(pair) ?? new Set<string>();
    if (seen.has(side) || ids.has(effector)) return null;
    ids.add(effector);
    sides.set(pair, seen.add(side));
    function contact(row: Table.IRow<string>): number {
      return row.stances?.[pair] ?? (pair === "hind" ? row.hindStance : undefined) ?? row.stance;
    }
    const touchdown: number = gait.phases[effector]!;
    const duty: number = interpolate(contact(a), contact(b)) / period;
    if (!(duty > 0 && duty < 1 && touchdown >= 0 && touchdown < 1) ||
        (!footfalls.length && touchdown !== 0)) return null;
    footfalls.push({ effector, touchdown, duty });
    if (pair === "fore") for (const hind of table.limbs)
      if (hind.pair === "hind" && gait.phases[hind.effector] === touchdown)
        pairs.push({ type: side === hind.side ? "lateral" : "diagonal", side, fore: effector, hind: hind.effector });
  }
  const strides: Legged.IStride[] = [];
  const stances: Legged.IStance[] = [];
  const instants: Legged.IPlan["instants"] = [];
  // The first reference stance is already planted at entry. At a whole
  // number of periods the final touchdown still belongs to the last stride.
  for (let index: number = 0; index <= count; ++index) {
    const from: number = start + index * period;
    if (from > end) break;
    if (from < end) {
      const to: number = start + (index + 1) * period;
      if (!(to > from && to <= Number.MAX_VALUE)) return null;
      strides.push({ index, start: from, end: to, gait: name, lead: "left", settled: 1, footfalls, pairs });
    }
    for (const foot of footfalls) {
      const on: number = from + foot.touchdown * period;
      if (on > end) continue;
      const off: number = on + foot.duty * period;
      if (!(off > on && off <= Number.MAX_VALUE)) return null;
      const effector: string = foot.effector;
      const stride: number = foot.touchdown === 0 && index > 0 ? index - 1 : index;
      stances.push({ effector, count: index + 1, stride, start: on, end: off });
      instants.push({ name: effector + "On" + (index + 1), time: on });
      if (off <= end) instants.push({ name: effector + "Off" + (index + 1), time: off });
      if (index || foot.touchdown) for (const pair of pairs) if (pair.fore === effector)
        instants.push({ name: pair.side + (pair.type === "diagonal" ? "DiagonalOn" : "LateralOn") + stride, time: on });
    }
  }
  stances.sort((x, y) => x.start - y.start);
  instants.sort((x, y) => x.time - y.time);
  return { start, end, period, gait, route, strides, stances, instants,
    ...(companion ? { companion: { start: companion.start, delay: companion.delay } } : {}) };
}
