import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryCurveInterpolationOperations as Curve,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";

import type { BodyCurve } from "./BodyCurve";
import { bodyRefusal } from "./bodyRefusal";
import { FRAMES } from "./FRAMES";
import type { IBodyGroup } from "./IBodyGroup";
import type { IBodyRefusal } from "./IBodyRefusal";
import type { IBodyMoment } from "./IBodyMoment";
import { peakShare } from "./peakShare";
import type { prepareBodyFreedoms } from "./prepareBodyFreedoms";
import { prepareJumpLink } from "./prepareJumpLink";

/** The trials that one solve may spend. */
const BUDGET: number = 200;
/** Share of a limit that an instant may miss before the change is solved there. */
const MARGIN: number = 0.5;
/** Seconds between two instants below which film shows nothing more. */
const FINEST: number = 1 / (32 * FRAMES);
/**
 * What a hold's free choice costs beside the change of a joint. The choice moves
 * no body, so it only decides between bodies that are as good.
 */
const CHOICE: number = 1e-6;

/** A time at which the change is solved, and where a jump begins a new piece of it. */
interface IKey {
  readonly time: number;
  /** From the reference here to the reference before the jump. */
  readonly jump: Float64Array | null;
}

/** An instant and the share that each of its limits takes under the curve found last. */
interface IChecked {
  readonly moment: IBodyMoment;
  shares: Float64Array;
}

/**
 * Prepare the least change over time that keeps every limit of a performance.
 *
 * The change is solved at its keys and runs between them on a monotone cubic.
 * It is weighed over time with the time constant of the body as an inverted
 * pendulum of leg length, the pace at which weight can be shifted: a change
 * costs its size and, over that time, its rate. Keys stand at the events. An
 * instant between them that still misses a limit becomes a key of the next solve,
 * which starts from the curve found so far.
 *
 * The instants themselves are no finer than the motion needs. Where the curvature
 * of a limit says that it peaks past its bound between two instants, the one
 * halfway between them is read as well.
 *
 * Where the reference itself jumps, the change has a value on either side that
 * takes the jump back, since a body never jumps.
 *
 * Inserting the worst instant and solving again follows the exchange method for
 * semi-infinite programs (Hettich and Kortanek, SIAM Review 35, 1993). The rows
 * at a key ask for slightly more than the limit, which lets the exchange end
 * (Mitsos, Global optimization of semi-infinite programs via restriction of the
 * right-hand side, Optimization 60, 2011). How much more only decides how many
 * keys it takes. The limit itself is checked on the curve, at every instant.
 *
 * What a hold leaves free has one value for the whole performance, so it is one
 * more block that the rows of every key with such a hold share.
 *
 * @param props.freedoms What the holds leave free. It keeps the values found last.
 * @param props.moments The first instants to keep, increasing in time, the left
 *   limit of a time before the right one.
 * @param props.between Read an instant between two of them, null where the
 *   reference has no pose.
 * @param props.broken Whether film would show a jump of the reference.
 * @returns The curve, or null where the reference keeps every limit. Where no
 *   change keeps them all it is the one that misses them least, with the refusal
 *   that says why.
 */
export function prepareBodyChange(props: {
  readonly body: Solve.IArticulatedBody;
  readonly stride: number;
  readonly freedoms: ReturnType<typeof prepareBodyFreedoms>;
  readonly moments: readonly IBodyMoment[];
  readonly broken: boolean;
  between(time: number): IBodyMoment | null;
}): { readonly curve: BodyCurve; readonly refusal: IBodyRefusal | null } | null {
  const { body, stride, freedoms, moments, broken, between } = props;
  const { count } = body;
  const change: Float64Array = new Float64Array(count);
  const rate: Float64Array = new Float64Array(count);
  const pace: number = Math.sqrt(stride / V.length(Gravity.down()));
  const jumps = new Map(moments.flatMap(({ time, jump }) => jump ? [[time, jump] as const] : []));
  const keyed = new Set<number>(moments.flatMap(({ time, event }) => event ? [time] : []));
  if (!keyed.size) for (const { time } of [moments[0]!, moments[moments.length - 1]!]) keyed.add(time);
  let checked: IChecked[] = moments.map((moment) => ({ moment, shares: new Float64Array(0) }));
  let curve: BodyCurve = (_time, _left, change, rate) => {
    change.fill(0);
    rate.fill(0);
  };
  if (!broken && !passed()) return null;
  freedoms.start();
  for (;;) {
    const keys: IKey[] = [...keyed].sort((a, b) => a - b).flatMap((time): IKey[] => {
      const jump = jumps.get(time);
      return jump ? [{ time, jump: null }, { time, jump }] : [{ time, jump: null }];
    });
    const start: Float64Array = new Float64Array(keys.length * count + freedoms.count);
    for (const [k, { time, jump }] of keys.entries()) {
      curve(time, !jump, change, rate);
      start.set(change, k * count);
    }
    start.set(freedoms.values, keys.length * count);
    const { point, refusal } = solve(keys, start);
    curve = connect(keys, point);
    freedoms.take(point, keys.length * count);
    if (refusal) return { curve, refusal };
    // Parts that a solve pushed together are watched by the next one.
    let touched: boolean = false;
    for (const item of checked) {
      item.shares = share(item.moment);
      if (keyed.has(item.moment.time) && item.moment.rows.apart.touch()) touched = true;
    }
    if (touched) continue;
    let missed: readonly number[] = worst(keys);
    while (!missed.length) {
      if (!refine()) return { curve, refusal: null };
      missed = worst(keys);
    }
    for (const time of missed) keyed.add(time);
  }

  /** Whether the reference alone passes a limit at any time. */
  function passed(): boolean {
    for (const item of checked) item.shares = share(item.moment);
    do if (checked.some(({ shares }) => shares.some((value) => value > 1))) return true;
    while (refine());
    return false;
  }
  function share({ time, left, rows }: IBodyMoment): Float64Array {
    curve(time, left, change, rate);
    return rows.shares(change, rate);
  }
  /** Read the instants between those already read where a limit may be passed, and tell whether there are any. */
  function refine(): boolean {
    const added: IChecked[] = passing();
    for (const item of added) item.shares = share(item.moment);
    checked = [...checked, ...added].sort((a, b) => a.moment.time - b.moment.time ||
      Number(b.moment.left) - Number(a.moment.left));
    return added.length > 0;
  }
  /** The instant of each span between two keys that misses its limits most. */
  function worst(keys: readonly IKey[]): number[] {
    const times = new Map<number, { time: number; miss: number }>();
    let span: number = 0;
    for (const [i, { moment: { time }, shares }] of checked.entries()) {
      while (span + 1 < keys.length && keys[span + 1]!.time <= time) ++span;
      const miss: number = shares.reduce((most, value) => Math.max(most, value), 0);
      if (!keyed.has(time)) {
        if (miss > Math.max(MARGIN, times.get(span)?.miss ?? 0)) times.set(span, { time, miss });
        continue;
      }
      // The rate at a key is read from the keys around it. A miss there asks for nearer ones.
      if (miss > 1) for (const [near, beside] of [[checked[i - 1], span - 1], [checked[i + 1], span]] as const)
        if (near && !keyed.has(near.moment.time) && !times.has(beside)) times.set(beside, { time: near.moment.time, miss: 0 });
    }
    return [...times.values()].map(({ time }) => time);
  }
  /** The instants halfway between two where a limit is passed. */
  function passing(): IChecked[] {
    return checked.flatMap(({ moment }, i) => {
      const next: IBodyMoment | undefined = checked[i + 1]?.moment;
      if (!next || next.time - moment.time < FINEST) return [];
      const at = (k: number) => ({ time: checked[k]!.moment.time, shares: checked[k]!.shares });
      const before = i > 0 && checked[i - 1]!.moment.time < moment.time ? at(i - 1) : null;
      const after = i + 2 < checked.length && checked[i + 2]!.moment.time > next.time ? at(i + 2) : null;
      if (peakShare([before, at(i), at(i + 1), after]) <= 1) return [];
      const read: IBodyMoment | null = between((moment.time + next.time) / 2);
      return read ? [{ moment: read, shares: new Float64Array(0) }] : [];
    });
  }
  /** The curve through solved keys, one piece from jump to jump. */
  function connect(keys: readonly IKey[], point: Float64Array): BodyCurve {
    const firsts: number[] = keys.flatMap(({ jump }, k) => k === 0 || jump ? [k] : []);
    const pieces = firsts.map((first, i) => {
      const last: number = firsts[i + 1] ?? keys.length;
      return { from: keys[first]!.time, read: Curve.prepareMonotonePath(
        keys.slice(first, last).map(({ time }) => time), point.slice(first * count, last * count), count) };
    });
    return (time, left, value, slope) => {
      let piece = pieces[0]!;
      for (const next of pieces) if (next.from < time || (next.from === time && !left)) piece = next;
      piece.read(time, value, slope);
    };
  }
  function solve(keys: readonly IKey[], start: Float64Array): { readonly point: Float64Array; readonly refusal: IBodyRefusal | null } {
    const lefts = new Map<number, number>(), rights = new Map<number, number>();
    for (const [k, { time, jump }] of keys.entries()) {
      if (!jump) lefts.set(time, k);
      rights.set(time, k);
    }
    const rows = checked.flatMap(({ moment }): IBodyGroup[] => {
      const block: number | undefined = (moment.left ? lefts : rights).get(moment.time);
      if (block === undefined) return [];
      const { time } = moment;
      const { group, gives, read, slope, name, apart, capture } = moment.rows;
      const at: number = block * count;
      read(start, at);
      apart.approach();
      // These read the pose that the rows before them moved.
      const clear = apart.rows();
      const before: number = block > 0 && !keys[block]!.jump ? block - 1 : block;
      const after: number = keys[block + 1] && !keys[block + 1]!.jump ? block + 1 : block;
      const kept = capture?.rows({ at, before: before * count, after: after * count,
        seconds: keys[after]!.time - keys[before]!.time });
      return [
        { blocks: gives ? [block, keys.length] : [block], group, time, name, read: (point) => read(point, at), slope },
        { blocks: [block], time, ...clear },
        ...kept ? [{ ...kept, time, name: () => "balance" }] : [],
      ];
    });
    // A key stands for the time halfway to its neighbours.
    const reach: number[] = keys.map(({ time }, k) =>
      ((keys[k + 1]?.time ?? time) - (keys[k - 1]?.time ?? time)) / (2 * pace) || 1);
    const most: number = Math.max(...reach);
    const links = keys.slice(1).map(({ time, jump }, k): IBodyGroup => {
      const span: number = jump ? 1 / FRAMES : Math.max(FINEST, time - keys[k]!.time);
      const weight: number = Math.sqrt(pace / span / most);
      const { group, read, slope } = jump ? prepareJumpLink(body, jump, weight) : linked(weight);
      return { blocks: [k, k + 1], group, time, slope, read: (point) => read(point, k * count, (k + 1) * count),
        name: (row) => `${body.variables[row % count]!.bone ?? "root"}.jump` };
    });
    // The rows of the holds read what this group takes over, so it comes first.
    const free: IBodyGroup[] = freedoms.count
      ? [{ ...freedoms.rows(keys.length * count), blocks: [keys.length], time: keys[0]!.time }] : [];
    const all: readonly IBodyGroup[] = [...free, ...rows, ...links];
    const problem: Solve.IConstrainedProblem = {
      sizes: [...keys.map(() => count), ...free.map(() => freedoms.count)],
      weights: [...reach.map((value) => value / most), ...free.map(() => CHOICE)],
      groups: all.map(({ group, blocks }) => ({ ...group, blocks })),
      read(point) {
        for (const { read } of all) read(point);
      },
      slope() {
        for (const { slope } of all) slope();
      },
    };
    const outcome: Solve.IConstrainedOutcome = Solve.prepareConstrainedDescent(problem)(start, BUDGET);
    return { point: outcome.point, refusal: outcome.termination === "solved" ? null : bodyRefusal(outcome, all) };
  }
  /** The rows that weigh the rate of the change between two keys. */
  function linked(weight: number) {
    const values: Float64Array = new Float64Array(count);
    const slopes: Float64Array = new Float64Array(count * 2 * count);
    for (let i: number = 0; i < count; ++i) {
      slopes[i * 2 * count + i] = -weight;
      slopes[i * 2 * count + count + i] = weight;
    }
    return { group: { kinds: new Uint8Array(count).fill(Solve.ConstrainedRow.preferred), values, slopes },
      read(point: Float64Array, before: number, after: number): void {
        for (let i: number = 0; i < count; ++i) values[i] = weight * (point[after + i]! - point[before + i]!);
      },
      slope(): void {} };
  }
}
