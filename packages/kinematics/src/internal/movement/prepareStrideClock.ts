import type {
  IAutoMovieMotionCycle as Cycle,
  IAutoMovieMotionLegged as Legged,
  IAutoMovieGaitTable as Table,
  IAutoMovieMotionLeggedTimingBinding as Timing,
} from "@automovie/interface";

import type { IRoute } from "./IRoute";
import type { IStrideClock } from "./IStrideClock";
import { prepareRoute } from "./prepareRoute";
import { sampleRoute } from "./sampleRoute";

// Cheetah-Software c71c5a13 convexMPC/Gait.cpp:39-57,75-98.
// The authored Hildebrand offsets and stance durations replace integer
// controller ticks. Preserve one clock across every limb and publication.
export function prepareStrideClock(
  source: Timing.ICourse, tempo: number | undefined, withers?: number,
  companion?: IStrideClock["companion"],
): IStrideClock | null {
  const { table, trajectory } = source;
  if (source.cues?.length || source.transition || (source.seed !== undefined &&
    tempo === undefined) ||
      !table.order.length || !table.limbs.length || !(table.reference > 0) ||
      !(Math.abs(tempo ?? 0) <= 1)) return null;
  const scale: number = table.scaling === "absolute"
    ? 1
    : Math.sqrt(withers! / table.reference);
  const route: IRoute | null = prepareRoute(trajectory);
  if (!route || !(scale > 0 &&
    scale <= Number.MAX_VALUE) || route.legs.some((
    leg,
    i,
  ) =>
    leg.reverse || leg.grade || leg.profile.type !== "profile" ||
    (i && route.legs[i - 1]!.end !== leg.start))) return null;
  const { start, end } = route;
  const first = table.gaits[table.order[0]!]!;
  if (
    !first?.rows.length ||
    !(table.hysteresis >= 0 &&
    Number.isFinite(table.hysteresis))
  )
    return null;
  const changes: number[] = [];
  for (let i = 1; i < table.order.length; ++i) {
    const previous = table.gaits[table.order[i - 1]!]!;
    const next = table.gaits[table.order[i]!]!;
    if (!next?.rows.length || !next.change) return null;
    const low = next.rows[0]!.speed;
    const high = previous.rows.at(-1)!.speed;
    const change = next.change.type === "speed"
      ? next.change.speed
      : next.change.type === "overlap"
        ? (low + high) / 2
        : NaN;
    if (!(change > (changes.at(-1) ??
      0) &&
      low <= change &&
      change <= high))
      return null;
    changes.push(change);
  }
  const variable = changes.length > 0;
  const stopping = first.rows.length > 1 && route.legs.some(({ profile }) =>
    profile.type === "profile" && profile.brake > 0 && profile.final === 0);
  const minimum = companion || stopping || variable ? first.rows[0]!.speed : 0;
  const strides: Legged.IStride[] = [];
  const stances: Legged.IStance[] = [];
  const instants: Legged.IPlan["instants"] = [];
  let active = 0;
  let row: ReturnType<typeof measureStride> = null;
  let prior = NaN;
  let from = start;
  for (let index = 0; from < end; ++index) {
    const speed = Math.max(
      minimum,
      (variable ? sampleRoute(route, from).speed : trajectory.cruise) / scale,
    );
    if (speed !== prior) {
      const band = index ? table.hysteresis : 0;
      while (active < changes.length && speed >= changes[active]! + band)
        ++active;
      while (active && speed < changes[active - 1]! - band) --active;
      row = measureStride(table, table.order[active]!, speed, scale, tempo);
      prior = speed;
    }
    if (!row) return null;
    const { name, period, footfalls, pairs } = row;
    const to = variable ? from + period : start + (index + 1) * period;
    if (!(to > from && to <= Number.MAX_VALUE &&
        (index +
          Math.ceil((end - from) / period)) * table.limbs.length * 3 < 0x1_0000_0000)) return null;
    const before = strides.at(-1);
    if (before && name !== before.gait)
      instants.push({ name: "gait:" + before.gait + "-" + name, time: from });
    strides.push({
      index,
      start: from,
      end: to,
      gait: name,
      lead: "left",
      settled: 1,
      footfalls,
      pairs,
    });
    from = to;
  }
  const initial = strides[0]!;
  // The reference foot lands at each boundary. Each other foot's contact
  // spans its duty share of the interval to that same foot's next landing.
  const contacts = variable
    ? table.limbs.map((_, i) =>
        Array.from({ length: strides.length + 3 }, (_, n) => {
          const stride = strides[Math.max(0, Math.min(n - 1, strides.length - 1))]!;
          const period = stride.end - stride.start;
          const foot = stride.footfalls[i]!;
          const start = stride.start + (n - 1 - stride.index + foot.touchdown) * period;
          const next = strides[n];
          const interval = next
            ? next.start + next.footfalls[i]!.touchdown * (next.end - next.start) - start
            : period;
          return { start, duration: foot.duty * interval };
        }),
      )
    : undefined;
  for (let index = 0; index <= strides.length; ++index) {
    const strideRow = strides[Math.min(index, strides.length - 1)]!;
    const from = strides[index]?.start ?? strideRow.end;
    if (from > end) break;
    const { footfalls, pairs } = strideRow;
    const period = variable ? strideRow.end - strideRow.start : row!.period;
    for (const [i, foot] of footfalls.entries()) {
      const contact = contacts?.[i]?.[index + 1];
      const on: number = contact?.start ?? from + foot.touchdown * period;
      if (on > end) continue;
      const off: number = on + (contact?.duration ?? foot.duty * period);
      if (!(off > on && off <= Number.MAX_VALUE)) return null;
      const effector: string = foot.effector;
      const stride: number = foot.touchdown === 0 && index > 0
        ? index - 1
        : index;
      stances.push({ effector, count: index + 1, stride, start: on, end: off });
      instants.push({ name: effector + "On" + (index + 1), time: on });
      if (off <= end)
        instants.push({ name: effector + "Off" + (index + 1), time: off });
      if (index || foot.touchdown) for (const pair of pairs) if (
        pair.fore ===
        effector
      )
        instants.push({ name: pair.side + (pair.type === "diagonal" ? "DiagonalOn" : "LateralOn") + stride, time: on });
    }
  }
  stances.sort((x, y) => x.start - y.start);
  instants.sort((x, y) => x.time - y.time);
  return {
    start,
    end,
    period: variable ? initial.end - start : row!.period,
    gait: table.gaits[initial.gait]!,
    route,
    strides,
    stances,
    instants,
    ...(contacts && { contacts }),
    ...(companion ? { companion: { start: companion.start, delay: companion.delay } } : {}),
  };
}

function measureStride(
  table: Timing.ICourse["table"], name: string, speed: number, scale: number, tempo?: number,
) {
  const gait = table.gaits[name];
  if (!gait || !Object.hasOwn(table.gaits, name)) return null;
  const rows = gait.rows;
  if (!rows.length) return null;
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
  const period: number = interpolate(a.stride, b.stride) +
    (tempo ??
    0) * interpolate(a.deviation, b.deviation);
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
      return row.stances?.[pair] ??
        (pair === "hind" ? row.hindStance : undefined) ??
        row.stance;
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
  return { name, period, footfalls, pairs };
}
