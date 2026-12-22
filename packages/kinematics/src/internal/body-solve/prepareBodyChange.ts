import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";

import { bodyRefusal } from "./bodyRefusal";
import { FRAMES } from "./FRAMES";
import { gatherBodyShares } from "./gatherBodyShares";
import type { IBodyGroup } from "./IBodyGroup";
import type { IBodyMoment } from "./IBodyMoment";
import type { IBodyRefusal } from "./IBodyRefusal";
import type { IBodyShare } from "./IBodyShare";
import type { IBodySolution } from "./IBodySolution";
import type { IBodySource } from "./IBodySource";
import { joinBodyWindows } from "./joinBodyWindows";
import { peakShare } from "./peakShare";
import type { prepareBodyFreedoms } from "./prepareBodyFreedoms";
import { prepareBodySpline } from "./prepareBodySpline";
import { prepareJumpLink } from "./prepareJumpLink";

/**
 * How often a window may eliminate its first controls, over all its solves.
 *
 * Ten seconds of two bodies may take two seconds to solve. With all of it in one
 * window they have 68 controls, and one takes 0.3 ms: 80 blocks of 48 variables
 * with one neighbour factored in 8.7 ms, and the two neighbours of a quadratic
 * spline cost 2.7 times the multiply-adds. A Newton step eliminates every control
 * once, so finer knots leave fewer steps. The bound is a count and no clock, which
 * keeps the result the same on every machine.
 */
const BUDGET: number = 2 / (68 * 0.3e-3);
/** The bytes that ten seconds of two bodies may take, which one solve must not pass alone. */
const LARGEST: number = 200e6;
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

/** Windows that are solved together, apart from all others. */
interface IPart extends joinBodyWindows.IJoined {
  /** The knots and the kept instants in its windows. A part with more of them is another problem. */
  readonly knots: number;
  readonly instants: number;
  /** The windows of the parts that it replaces, where the curve may have gone back to the reference. */
  readonly former: readonly joinBodyWindows.IWindow[];
  readonly layout: Spline;
  /** The controls of its spline, then the values of its freedoms. */
  point: Float64Array;
  /** The controls that its windows have eliminated, and how many they may. */
  spent: number;
  readonly limit: number;
  /** Whether something changed that asks for another solve. */
  stale: boolean;
  refusal: IBodyRefusal | null;
}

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
 * Windows that have nothing to do with each other are solved apart, each with a
 * step length and a budget of its own. One that has no solution is refused and
 * keeps the curve that misses least, and the others go on. What a hold leaves
 * free has one value for the whole performance, so windows with such a hold are
 * solved together.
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
 * @param props.actors The bodies that change together.
 * @param props.freedoms What the holds leave free. It keeps the values found last.
 * @param props.moments The first instants to keep, increasing in time, the left
 *   limit of a time before the right one.
 * @param props.sought The times that ask for a change even where every limit is
 *   kept: where film would show a jump of the reference, and where a force pushes
 *   a body.
 * @param props.ease Give the freedoms the values that a solve starts from.
 * @param props.between Read an instant between two of them, null where the
 *   reference has no pose.
 * @returns The change, or null where the reference keeps every limit.
 */
export function prepareBodyChange(props: {
  readonly actors: readonly { readonly body: Solve.IArticulatedBody; readonly stride: number }[];
  readonly freedoms: ReturnType<typeof prepareBodyFreedoms>;
  readonly moments: readonly IBodyMoment[];
  readonly sought: readonly number[];
  ease(): void;
  between(time: number): IBodyMoment | null;
}): IBodySolution | null {
  const { actors, freedoms, moments, between } = props;
  const stride: number = actors.reduce((most, actor) => Math.max(most, actor.stride), 0);
  const pace: number = Math.sqrt(stride / V.length(Gravity.down()));
  /** The time in which a change of a whole leg's length dies away to what film cannot show. */
  const reach: number = pace * Math.log(stride / Film.FILM_REFINEMENT);
  const from: number = moments[0]!.time, to: number = moments[moments.length - 1]!.time;
  const jumps = new Map(moments.flatMap(({ time, jumps: list }) => list.some((jump) => jump) ? [[time, list] as const] : []));
  const changes: readonly Float64Array[] = actors.map(({ body }) => new Float64Array(body.count));
  const rates: readonly Float64Array[] = actors.map(({ body }) => new Float64Array(body.count));
  /** The variables of all actors in the controls of one index. */
  const width: number = actors.reduce((sum, { body }) => sum + body.count, 0);

  // A single instant leaves no time to change over.
  if (from === to) return null;
  let knots: readonly number[] = lay();
  const missed = new Set<number>(props.sought);
  const held = new Map<IBodySource, Solve.IConstrainedHeld>();
  let checked: IChecked[] = moments.map((moment) => ({ moment, bound: true, shares: new Float64Array(0) }));
  let parts: readonly IPart[] = [];
  const effort = { solves: 0, steps: 0, trials: 0, bytes: 0 };
  for (const item of checked) measure(item);
  judge();
  if (!missed.size) return null;
  props.ease();
  for (const item of checked) if (item.moment.free.length) measure(item);
  judge();
  for (;;) {
    const next: readonly IPart[] = divide();
    const open: readonly IPart[] = next.filter((part) => !parts.includes(part));
    parts = next;
    if (!open.length) break;
    for (const part of open) run(part);
    judge();
  }
  return settle();

  /** Fill the changes and rates of the curve found last. */
  function read(time: number, left: boolean): void {
    const part: IPart | undefined = parts.find((item) => covers(item.windows, time));
    gatherBodyShares(part?.layout.read(time, left) ?? [], part?.point ?? new Float64Array(0), changes, rates);
  }
  /** The knots at the events, and between them no farther apart than the time constant. */
  function lay(): number[] {
    const events: number[] = [...new Set([from, ...moments.flatMap(({ time, event }) => event ? [time] : []), to])]
      .sort((a, b) => a - b);
    return events.flatMap((time, i) => {
      const span: number = (events[i + 1] ?? time) - time;
      const count: number = Math.max(1, Math.ceil(span / pace));
      return new Array(count).fill(0).map((_, k) => time + span * k / count);
    });
  }
  /** The spans around the missed instants, each from knot to knot. */
  function windows(): joinBodyWindows.IWindow[] {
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
  /** The parts to solve now. One whose problem did not change stays the same object. */
  function divide(): IPart[] {
    const kept: readonly IBodyMoment[] = checked.flatMap(({ moment, bound }) => bound ? [moment] : []);
    return joinBodyWindows(windows(), kept).map((joined): IPart => {
      const { windows: spans, free } = joined;
      const old: readonly IPart[] = parts.filter((part) => part.free.some((id) => free.includes(id)) ||
        part.windows.some((window) => spans.some((span) => span.from <= window.to && window.from <= span.to)));
      const inside: number = knots.filter((knot) => covers(spans, knot)).length;
      const instants: number = kept.filter(({ time }) => covers(spans, time)).length;
      const [known] = old;
      if (known && old.length === 1 && known.free.length === free.length && known.windows.length === spans.length &&
        known.windows.every((window, i) => window.from === spans[i]!.from && window.to === spans[i]!.to) &&
        (known.refusal || (!known.stale && known.knots === inside && known.instants === instants))) return known;
      const layout: Spline = prepareBodySpline({ knots, windows: spans, jumps: new Set(jumps.keys()), interval: { from, to } });
      const fresh: readonly joinBodyWindows.IWindow[] = spans.filter((span) => !old.some((part) =>
        part.windows.some((window) => span.from <= window.to && window.from <= span.to)));
      const added: number = layout.spans.filter((control) => covers(fresh, control.from) && covers(fresh, control.to)).length;
      return { ...joined, knots: inside, instants, former: old.flatMap((part) => part.windows), layout,
        point: carry(layout, free), refusal: null, stale: false,
        spent: old.reduce((sum, part) => sum + part.spent, 0),
        limit: old.reduce((sum, part) => sum + part.limit, BUDGET * added) };
    });
  }
  /**
   * The controls that show the curve found last on a finer or wider spline.
   *
   * A control is the blossom of the curve at its two knots, `2 f(m) - (f(u) +
   * f(v)) / 2` for the quadratic between them (Ramshaw, Blossoms are polar forms,
   * Computer Aided Geometric Design 6, 1989).
   */
  function carry(next: Spline, free: readonly string[]): Float64Array {
    const start: Float64Array = new Float64Array(next.count * width +
      free.reduce((sum, id) => sum + freedoms.choices.get(id)!.length, 0));
    let end: number = next.count * width;
    for (const id of free) {
      const values: Float64Array = freedoms.choices.get(id)!;
      start.set(values, end);
      end += values.length;
    }
    for (const [control, { from: u, to: v, left }] of next.spans.entries())
      for (const [time, side, share] of [[u, left, -0.5], [(u + v) / 2, left, 2], [v, left || u < v, -0.5]] as const) {
        read(time, side);
        let at: number = control * width;
        for (const values of changes) for (const value of values) start[at++]! += share * value;
      }
    return start;
  }
  /**
   * The bytes that a solve of a part takes: the joined system, which holds three
   * controls in a row, with its copy, and the slopes and the curvature of the
   * rows at every kept instant.
   */
  function weigh({ layout, windows: spans }: IPart): number {
    let count: number = 2 * 3 * layout.count * width * width;
    for (const { moment, bound } of checked) if (bound && covers(spans, moment.time))
      for (const { columns, open, bend } of moment.sources) {
        const across: number = columns.reduce((sum, column) => sum + (column.type === "free"
          ? freedoms.choices.get(column.id)!.length : actors[column.actor]!.body.count), 0);
        count += across * (open().kinds.length + (bend ? across : 0));
      }
    return Float64Array.BYTES_PER_ELEMENT * count;
  }
  /** Solve a part, and halve its spans or refuse it where it misses a limit still. */
  function run(part: IPart): void {
    const { layout, windows: spans, free } = part;
    const bytes: number = weigh(part);
    if (bytes > LARGEST) {
      part.refusal = { termination: "exhausted", witness: {
        task: `${actors.length} joined bodies at ${part.instants} instants`, iterations: 0,
        measured: bytes / 1e6, bound: LARGEST / 1e6, unit: "MB", interval: { start: spans[0]!.from, end: spans.at(-1)!.to } } };
      return;
    }
    const { outcome, groups } = solve(part);
    ++effort.solves;
    effort.steps += outcome.steps;
    effort.trials += outcome.trials;
    effort.bytes = Math.max(effort.bytes, bytes);
    part.point = outcome.point;
    // A solve that takes no step still costs its reading.
    part.spent += Math.max(1, outcome.steps) * layout.count;
    let at: number = layout.count * width;
    for (const id of free) {
      freedoms.take(id, part.point, at);
      at += freedoms.choices.get(id)!.length;
    }
    let short: boolean = false;
    for (const item of checked) {
      const { moment, bound } = item;
      const inside: boolean = covers(spans, moment.time);
      if (!inside && !covers(part.former, moment.time) && !moment.free.some((id) => free.includes(id))) continue;
      measure(item);
      if (!bound || !inside) continue;
      // Parts of bodies that the solve pushed together are watched by the next one.
      if (moment.touch()) part.stale = true;
      if (item.shares.some((share) => share > 1)) short = true;
    }
    if (outcome.termination === "solved" || !short) return;
    const failed: readonly IBodyGroup[] = groups.filter((item) => misses(item));
    for (const { source } of failed) if (source) held.delete(source);
    if (part.spent < part.limit && soften(failed.map(({ time }) => time))) part.stale = true;
    else part.refusal = bodyRefusal(outcome, groups);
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
  /** Whether a time lies where no change keeps every limit, so that nothing more is asked there. */
  function rests(time: number): boolean {
    return parts.some(({ refusal, windows: spans }) => refusal && covers(spans, time));
  }
  /**
   * Keep every instant that misses a limit and was not kept before, and read
   * those between them where a limit may be passed.
   */
  function judge(): void {
    for (;;) {
      let found: boolean = false;
      for (const item of checked) {
        const { time } = item.moment;
        if (!item.shares.some((share) => share > 1) || rests(time) ||
          (item.bound && parts.some((part) => covers(part.windows, time)))) continue;
        item.bound = true;
        missed.add(time);
        found = true;
      }
      if (found) return;
      const added: IChecked[] = passing();
      if (!added.length) return;
      for (const item of added) measure(item);
      checked = [...checked, ...added].sort((a, b) => a.moment.time - b.moment.time ||
        Number(b.moment.left) - Number(a.moment.left));
    }
  }
  function measure(item: IChecked): void {
    read(item.moment.time, item.moment.left);
    item.moment.move(changes, rates);
    item.shares = item.moment.shares();
  }
  /** The instants halfway between two where a limit is passed. */
  function passing(): IChecked[] {
    return checked.flatMap(({ moment }, i) => {
      const next: IBodyMoment | undefined = checked[i + 1]?.moment;
      if (!next || next.time - moment.time < FINEST || rests((moment.time + next.time) / 2)) return [];
      const at = (k: number) => ({ time: checked[k]!.moment.time, shares: checked[k]!.shares });
      const before = i > 0 && checked[i - 1]!.moment.time < moment.time ? at(i - 1) : null;
      const after = i + 2 < checked.length && checked[i + 2]!.moment.time > next.time ? at(i + 2) : null;
      if (peakShare([before, at(i), at(i + 1), after]) <= 1) return [];
      const middle: IBodyMoment | null = between((moment.time + next.time) / 2);
      return middle ? [{ moment: middle, bound: false, shares: new Float64Array(0) }] : [];
    });
  }
  function solve({ layout, point: start, free, windows: spans, spent, limit }: IPart) {
    const { count } = layout;
    const size: number = actors.length;
    const shown = checked.flatMap(({ moment, bound }) => {
      if (!bound) return [];
      const shares: readonly IBodyShare[] = layout.read(moment.time, moment.left);
      if (!shares.length) return [];
      gatherBodyShares(shares, start, changes, rates);
      moment.move(changes, rates);
      moment.approach();
      return [{ moment, shares }];
    });
    /** One block of its own for each freedom, after those of the controls. */
    const blocks: ReadonlyMap<string, Solve.IConstrainedPart> = new Map(free.map((id, i) => [id, one(count * size + i)]));
    const judged = shown.flatMap(({ moment, shares }) => {
      // The rows that read the same columns share one list of parts.
      const lists = new Map<string, readonly Solve.IConstrainedPart[]>();
      return moment.sources.flatMap((source): IBodyGroup[] => {
        const { kinds, values, slopes } = source.open();
        if (!kinds.length) return [];
        const key: string = source.columns.map((column) => `${column.type} ${column.type === "free" ? column.id : column.actor}`).join();
        const list = lists.get(key) ?? source.columns.map((column): Solve.IConstrainedPart => column.type === "free"
          ? blocks.get(column.id)!
          : shares.map((share) => ({ block: share.control * size + column.actor,
            weight: column.type === "rate" ? share.rate : share.value })));
        lists.set(key, list);
        return [{ group: { kinds, values, slopes, parts: list, ...source.bend ? { bend: source.bend } : {} },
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
    let at: number = count * width;
    const given = free.map((id) => {
      const rows = freedoms.rows(id, at);
      const { group: { values } } = rows;
      at += values.length / 2;
      return { ...rows, block: blocks.get(id)!, variables: values.length / 2 };
    });
    const groups: readonly IBodyGroup[] = [
      ...judged,
      ...joined.map(({ group, time, name }) => ({ group, time, name, unit: () => ({ amount: 1, unit: "m" as const }), source: null })),
      ...given.map(({ group, name, unit, block }) => ({ group: { ...group, parts: [block] }, time: spans[0]!.from, name, unit, source: null })),
    ];
    const problem: Solve.IConstrainedProblem = {
      sizes: [...new Array(count).fill(0).flatMap(() => actors.map(({ body }) => body.count)), ...given.map(({ variables }) => variables)],
      weights: [...weights.flatMap((weight) => actors.map(() => weight)), ...given.map(() => CHOICE)],
      groups: groups.map(({ group }) => group),
      read(values): void {
        // The rows of the holds read what these groups take over, so they are read first.
        for (const item of given) item.read(values);
        for (const { moment, shares } of shown) {
          gatherBodyShares(shares, values, changes, rates);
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
      point: start, held: groups.map(({ source, group }) => resume(source, group.values.length)) }, Math.floor(Math.max(0, limit - spent) / count));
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
    const list: readonly Solve.IConstrainedPart[] = [[{ block: after, weight: 1 }, { block: before, weight: -1 }]];
    return {
      group: { kinds: new Uint8Array(count).fill(Solve.ConstrainedRow.preferred), values, slopes, parts: list },
      time: from, name: (row: number): string => `${body.variables[row]!.bone ?? "root"}.rate`,
      read(point: Float64Array): void {
        for (let i: number = 0; i < count; ++i) values[i] = weight * (point[at + width + i]! - point[at + i]!);
      },
      slope(): void {},
    };
  }
  /** Bring what the parts found into one list of pieces, without anything of the search. */
  function settle(): IBodySolution {
    let first: number = 0;
    const laid = parts.flatMap(({ layout, point }) => {
      const start: number = first;
      first += layout.count;
      return [{ start, layout, point }];
    });
    const controls: Float64Array = new Float64Array(first * width);
    for (const { start, layout, point } of laid) controls.set(point.subarray(0, layout.count * width), start * width);
    return {
      pieces: laid.flatMap(({ start, layout }) => layout.pieces.map((piece) => ({ ...piece, first: start + piece.first })))
        .sort((a, b) => a.from - b.from),
      controls, choices: freedoms.choices,
      refusals: parts.flatMap(({ refusal }) => refusal ? [refusal] : []),
      effort: { ...effort, instants: checked.length },
    };
  }
}

function covers(windows: readonly joinBodyWindows.IWindow[], time: number): boolean {
  return windows.some((window) => window.from <= time && time <= window.to);
}

function one(block: number): Solve.IConstrainedPart {
  return [{ block, weight: 1 }];
}

/** Whether a solve left a row of a group past its limit by more than it counts as met. */
function misses({ group: { kinds, values } }: IBodyGroup): boolean {
  return values.some((value, row) => kinds[row] !== Solve.ConstrainedRow.preferred &&
    (kinds[row] === Solve.ConstrainedRow.atMost ? value : Math.abs(value)) > Solve.FEASIBLE);
}
