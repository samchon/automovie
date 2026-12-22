import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";

import type { BodyCurve } from "./BodyCurve";
import { bodyRefusal } from "./bodyRefusal";
import { FRAMES } from "./FRAMES";
import type { IBodyGroup } from "./IBodyGroup";
import type { IBodyMoment } from "./IBodyMoment";
import type { IBodyRefusal } from "./IBodyRefusal";
import type { IBodyShare } from "./IBodyShare";
import type { IBodySource } from "./IBodySource";
import { peakShare } from "./peakShare";
import type { prepareBodyFreedoms } from "./prepareBodyFreedoms";
import { prepareBodySpline } from "./prepareBodySpline";
import { prepareJumpLink } from "./prepareJumpLink";

/** The trials that one solve may spend. */
const BUDGET: number = 200;
/** Seconds between two instants below which film shows nothing more. */
const FINEST: number = 1 / (32 * FRAMES);
/**
 * What a hold's free choice costs beside the change of a joint. The choice moves
 * no body, so it only decides between bodies that are as good.
 */
const CHOICE: number = Math.sqrt(Number.EPSILON);

/** An instant and the share that each of its limits takes under the curve found last. */
interface IChecked {
  readonly moment: IBodyMoment;
  /** Whether the solve keeps its limits. The others are only looked at. */
  bound: boolean;
  shares: Float64Array;
}

type Spline = ReturnType<typeof prepareBodySpline>;

/**
 * Prepare the least change over time that keeps every limit of a performance.
 *
 * The change is a quadratic spline. It is weighed over time with the time
 * constant of the body as an inverted pendulum of leg length, the pace at which
 * weight can be shifted: a change costs its size and, over that time, its rate.
 * Without a limit it dies away with that time constant, so it is sought only
 * around the instants that miss a limit, as far as it could still be seen.
 * Elsewhere the reference is shown.
 *
 * Limits are kept at the instants. Where the curvature of a limit says that it
 * peaks past its bound between two of them, the one halfway is read as well, and
 * kept by the next solve where it misses. That is the exchange method for
 * semi-infinite programs (Hettich and Kortanek, SIAM Review 35, 1993). The rows
 * ask for slightly more than the limit, which lets the exchange end (Mitsos,
 * Global optimization of semi-infinite programs via restriction of the
 * right-hand side, Optimization 60, 2011). Every solve starts from the curve,
 * the forces and the penalties of the last one.
 *
 * Where the spline is too stiff for the limits, its spans are halved there, down
 * to the time of one picture.
 *
 * Where the reference itself jumps, the change has a value on either side that
 * takes the jump back, since a body never jumps.
 *
 * What a hold leaves free has one value for the whole performance, so it is one
 * more block that the rows of every instant with such a hold share.
 *
 * @param props.actors The bodies that change together.
 * @param props.freedoms What the holds leave free. It keeps the values found last.
 * @param props.moments The first instants to keep, increasing in time, the left
 *   limit of a time before the right one.
 * @param props.between Read an instant between two of them, null where the
 *   reference has no pose.
 * @param props.broken The times at which film would show a jump of the reference.
 * @returns The curve, or null where the reference keeps every limit. Where no
 *   change keeps them all it is the one that misses them least, with the refusal
 *   that says why.
 */
export function prepareBodyChange(props: {
  readonly actors: readonly { readonly body: Solve.IArticulatedBody; readonly stride: number }[];
  readonly freedoms: ReturnType<typeof prepareBodyFreedoms>;
  readonly moments: readonly IBodyMoment[];
  readonly broken: readonly number[];
  between(time: number): IBodyMoment | null;
}): { readonly curve: BodyCurve; readonly refusal: IBodyRefusal | null } | null {
  const { actors, freedoms, moments, between } = props;
  const stride: number = actors.reduce((most, actor) => Math.max(most, actor.stride), 0);
  const pace: number = Math.sqrt(stride / V.length(Gravity.down()));
  /** The time in which a change of a whole leg's length dies away to what film cannot show. */
  const reach: number = pace * Math.log(stride / Film.FILM_REFINEMENT);
  const from: number = moments[0]!.time, to: number = moments[moments.length - 1]!.time;
  const jumps = new Map(moments.flatMap(({ time, jumps: list }) => list.some((jump) => jump) ? [[time, list] as const] : []));
  const changes: readonly Float64Array[] = actors.map(({ body }) => new Float64Array(body.count));
  const rates: readonly Float64Array[] = actors.map(({ body }) => new Float64Array(body.count));
  /** First variable of each actor in the controls of one index, and their number. */
  const width: number = actors.reduce((sum, { body }) => sum + body.count, 0);

  // A single instant leaves no time to change over.
  if (from === to) return null;
  let knots: readonly number[] = lay();
  const missed = new Set<number>(props.broken);
  const held = new Map<IBodySource, Solve.IConstrainedHeld>();
  let checked: IChecked[] = moments.map((moment) => ({ moment, bound: true, shares: new Float64Array(0) }));
  let spline: Spline | null = null;
  let point: Float64Array = new Float64Array(0);
  judge();
  if (!missed.size) return null;
  freedoms.start();
  for (;;) {
    const next: Spline = prepareBodySpline({ knots, windows: windows(), jumps: new Set(jumps.keys()), interval: { from, to } });
    const start: Float64Array = carry(next);
    spline = next;
    const { outcome, groups } = solve(next, start);
    point = outcome.point;
    freedoms.take(point, next.count * width);
    if (outcome.termination !== "solved") {
      const failed: readonly IBodyGroup[] = groups.filter((item) => misses(item));
      for (const { source } of failed) if (source) held.delete(source);
      if (soften(failed.map(({ time }) => time))) continue;
      return { curve: read, refusal: bodyRefusal(outcome, groups) };
    }
    // Parts that a solve pushed together are watched by the next one.
    let touched: boolean = false;
    for (const { moment, bound } of checked) {
      if (!bound || !next.holds(moment.time)) continue;
      show(moment);
      if (moment.touch()) touched = true;
    }
    if (!judge() && !touched) return { curve: read, refusal: null };
  }

  /** Fill the changes and rates of the curve found last. */
  function read(time: number, left: boolean, moved: readonly Float64Array[], moving: readonly Float64Array[]): void {
    gather(spline?.read(time, left) ?? [], point, moved, moving);
  }
  /** Sum the controls that a time takes. */
  function gather(shares: readonly IBodyShare[], controls: Float64Array,
    moved: readonly Float64Array[], moving: readonly Float64Array[]): void {
    for (const values of moved) values.fill(0);
    for (const values of moving) values.fill(0);
    for (const { control, value, rate } of shares) {
      let at: number = control * width;
      for (const [a, values] of moved.entries())
        for (let i: number = 0; i < values.length; ++i, ++at) {
          values[i]! += value * controls[at]!;
          moving[a]![i]! += rate * controls[at]!;
        }
    }
  }
  function show(moment: IBodyMoment): void {
    read(moment.time, moment.left, changes, rates);
    moment.move(changes, rates);
  }
  /** The knots at the events, and between them no farther apart than the time constant. */
  function lay(): number[] {
    const events: number[] = [...new Set([from, ...moments.flatMap(({ time, event }) => event ? [time] : []), to])]
      .sort((a, b) => a - b);
    return events.flatMap((time, i) => {
      const span: number = (events[i + 1] ?? time) - time;
      const parts: number = Math.max(1, Math.ceil(span / pace));
      return new Array(parts).fill(0).map((_, k) => time + span * k / parts);
    });
  }
  /** The spans around the missed instants, each from knot to knot. */
  function windows(): { from: number; to: number }[] {
    const result: { from: number; to: number }[] = [];
    for (const time of [...missed].sort((a, b) => a - b)) {
      const begin: number = knots.reduce((last, knot) => knot <= time - reach ? knot : last, from);
      const end: number = knots.reduceRight((last, knot) => knot >= time + reach ? knot : last, to);
      const open = result[result.length - 1];
      if (open && begin <= open.to) open.to = Math.max(open.to, end);
      else result.push({ from: begin, to: end });
    }
    return result;
  }
  /**
   * The controls that show the curve found last on a finer or wider spline.
   *
   * A control is the blossom of the curve at its two knots, `2 f(m) - (f(u) +
   * f(v)) / 2` for the quadratic between them (Ramshaw, Blossoms are polar forms,
   * Computer Aided Geometric Design 6, 1989).
   */
  function carry(next: Spline): Float64Array {
    const start: Float64Array = new Float64Array(next.count * width + freedoms.count);
    start.set(freedoms.values, next.count * width);
    for (const [control, { from: u, to: v, left }] of next.spans.entries())
      for (const [time, side, share] of [[u, left, -0.5], [(u + v) / 2, left, 2], [v, left || u < v, -0.5]] as const) {
        read(time, side, changes, rates);
        let at: number = control * width;
        for (const values of changes) for (const value of values) start[at++]! += share * value;
      }
    return start;
  }
  /** Halve the spans of the spline around some times, and tell whether any was longer than a picture. */
  function soften(times: readonly number[]): boolean {
    const added = new Set<number>();
    for (const time of times) for (const [i, knot] of knots.entries()) {
      const next: number | undefined = knots[i + 1];
      if (next !== undefined && knot <= time && time <= next && next - knot > 1 / FRAMES) added.add((knot + next) / 2);
    }
    knots = [...knots, ...added].sort((a, b) => a - b);
    return added.size > 0;
  }
  /**
   * Measure every instant under the curve found last, and those between them where
   * a limit may be passed. Tell whether one misses that the solve did not keep.
   */
  function judge(): boolean {
    for (const item of checked) measure(item);
    for (;;) {
      let found: boolean = false;
      for (const item of checked) {
        const { time } = item.moment;
        if (!item.shares.some((share) => share > 1) || (item.bound && spline?.holds(time))) continue;
        item.bound = true;
        missed.add(time);
        found = true;
      }
      if (found) return true;
      const added: IChecked[] = passing();
      if (!added.length) return false;
      for (const item of added) measure(item);
      checked = [...checked, ...added].sort((a, b) => a.moment.time - b.moment.time ||
        Number(b.moment.left) - Number(a.moment.left));
    }
  }
  function measure(item: IChecked): void {
    show(item.moment);
    item.shares = item.moment.shares();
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
      const middle: IBodyMoment | null = between((moment.time + next.time) / 2);
      return middle ? [{ moment: middle, bound: false, shares: new Float64Array(0) }] : [];
    });
  }
  function solve(layout: Spline, start: Float64Array) {
    const { count } = layout;
    const size: number = actors.length;
    const shown = checked.flatMap(({ moment, bound }) => {
      if (!bound) return [];
      const shares: readonly IBodyShare[] = layout.read(moment.time, moment.left);
      if (!shares.length) return [];
      gather(shares, start, changes, rates);
      moment.move(changes, rates);
      moment.approach();
      return [{ moment, shares }];
    });
    const free: Solve.IConstrainedPart = [{ block: count * size, weight: 1 }];
    const judged = shown.flatMap(({ moment, shares }) => {
      // The rows that read the same columns share one list of parts.
      const lists = new Map<string, readonly Solve.IConstrainedPart[]>();
      return moment.sources.flatMap((source): IBodyGroup[] => {
        const { kinds, values, slopes } = source.open();
        if (!kinds.length) return [];
        const key: string = source.columns.map((column) => column.type === "free" ? "free" : `${column.type} ${column.actor}`).join();
        const parts = lists.get(key) ?? source.columns.map((column): Solve.IConstrainedPart => column.type === "free" ? free
          : shares.map((share) => ({ block: share.control * size + column.actor,
            weight: column.type === "rate" ? share.rate : share.value })));
        lists.set(key, parts);
        return [{ group: { kinds, values, slopes, parts, ...source.bend ? { bend: source.bend } : {} },
          time: moment.time, name: source.name, unit: source.unit, source }];
      });
    });
    const { weights, links } = layout.costs(pace);
    const joined = [
      ...links.flatMap(({ control, weight }) => actors.map(({ body }, a) =>
        linked(body, control * size + a, (control + 1) * size + a, control * width + offset(a), weight))),
      ...layout.seams.flatMap(({ time, before, after }) => actors.map(({ body }, a) => {
        // The one before a jump and the one after it are a picture apart.
        const link = prepareJumpLink(body, jumps.get(time)![a] ?? new Float64Array(body.count), Math.sqrt(pace * FRAMES));
        return { group: { ...link.group, parts: [one(before * size + a), one(after * size + a)] }, time,
          name: (row: number): string => `${body.variables[row % body.count]!.bone ?? "root"}.jump`,
          read: (values: Float64Array): void => link.read(values, before * width + offset(a), after * width + offset(a)),
          slope: link.slope };
      })),
    ];
    // The rows of the holds read what this group takes over, so it is read first.
    const given = freedoms.count ? freedoms.rows(count * width) : null;
    const groups: readonly IBodyGroup[] = [
      ...judged,
      ...joined.map(({ group, time, name }) => ({ group, time, name, unit: () => ({ amount: 1, unit: "m" as const }), source: null })),
      ...given ? [{ group: { ...given.group, parts: [free] }, time: from, name: given.name, unit: given.unit, source: null }] : [],
    ];
    const problem: Solve.IConstrainedProblem = {
      sizes: [...new Array(count).fill(0).flatMap(() => actors.map(({ body }) => body.count)), ...given ? [freedoms.count] : []],
      weights: [...weights.flatMap((weight) => actors.map(() => weight)), ...given ? [CHOICE] : []],
      groups: groups.map(({ group }) => group),
      read(values): void {
        given?.read(values);
        for (const { moment, shares } of shown) {
          gather(shares, values, changes, rates);
          moment.move(changes, rates);
          for (const source of moment.sources) source.read();
        }
        for (const link of joined) link.read(values);
      },
      slope(): void {
        for (const { source } of judged) source!.slope();
        for (const link of joined) link.slope();
      },
    };
    const outcome: Solve.IConstrainedOutcome = Solve.prepareConstrainedDescent(problem)({
      point: start, held: groups.map(({ source, group }) => resume(source, group.values.length)) }, BUDGET);
    for (const [g, { source }] of groups.entries()) if (source) held.set(source, outcome.held[g]!);
    return { outcome, groups };
  }
  /** What the last solve found for a source. Rows that it did not have press with nothing yet. */
  function resume(source: IBodySource | null, rows: number): Solve.IConstrainedHeld | null {
    const known: Solve.IConstrainedHeld | undefined = source ? held.get(source) : undefined;
    if (!known) return null;
    const forces: Float64Array = new Float64Array(rows);
    forces.set(known.forces);
    return { forces, penalty: known.penalty };
  }
  function offset(actor: number): number {
    return actors.slice(0, actor).reduce((sum, { body }) => sum + body.count, 0);
  }
  /** The rows that weigh the rate of the change between two controls. */
  function linked(body: Solve.IArticulatedBody, before: number, after: number, at: number, weight: number) {
    const { count } = body;
    const values: Float64Array = new Float64Array(count);
    const slopes: Float64Array = new Float64Array(count * count);
    for (let i: number = 0; i < count; ++i) slopes[i * count + i] = weight;
    const parts: readonly Solve.IConstrainedPart[] = [[{ block: after, weight: 1 }, { block: before, weight: -1 }]];
    return {
      group: { kinds: new Uint8Array(count).fill(Solve.ConstrainedRow.preferred), values, slopes, parts },
      time: from, name: (row: number): string => `${body.variables[row]!.bone ?? "root"}.rate`,
      read(point: Float64Array): void {
        for (let i: number = 0; i < count; ++i) values[i] = weight * (point[at + width + i]! - point[at + i]!);
      },
      slope(): void {},
    };
  }
}

function one(block: number): Solve.IConstrainedPart {
  return [{ block, weight: 1 }];
}

/** Whether a solve left a row of a group past its limit by more than it counts as met. */
function misses({ group: { kinds, values } }: IBodyGroup): boolean {
  return values.some((value, row) => kinds[row] !== Solve.ConstrainedRow.preferred &&
    (kinds[row] === Solve.ConstrainedRow.atMost ? value : Math.abs(value)) > Solve.FEASIBLE);
}
