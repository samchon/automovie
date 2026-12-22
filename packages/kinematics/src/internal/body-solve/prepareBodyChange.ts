import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";

import { bodyRefusal } from "./bodyRefusal";
import { BodyRow } from "./BodyRow";
import { FRAMES } from "./FRAMES";
import type { IBodyMoment } from "./IBodyMoment";
import type { IBodyPlan } from "./IBodyPlan";
import type { IBodySite } from "./IBodySite";
import type { IBodySolution } from "./IBodySolution";
import type { IBodySource } from "./IBodySource";
import { joinBodyRefusals } from "./joinBodyRefusals";
import { peakShare } from "./peakShare";
import { pickBodySites } from "./pickBodySites";
import type { prepareBodyFreedoms } from "./prepareBodyFreedoms";
import { prepareBodyKeys } from "./prepareBodyKeys";
import { solveBodyKeys } from "./solveBodyKeys";

/**
 * The Newton steps that a performance has for each of its solves.
 *
 * A solve ends by itself where it has converged or where its violation is
 * stationary. The number only stops one that does neither, and is chosen as a
 * round one far above what those take. No time stands behind it, and a count
 * gives the same result on every machine.
 */
const STEPS: number = 100;
/**
 * The most steps of one solve, `STEPS` under each penalty that its rows may go
 * through. It takes what easier solves have left, so all of them together never
 * take more than `STEPS` each and `HARDEST` once.
 */
const HARDEST: number = Solve.PENALTIES.length * STEPS;
/** Seconds between two instants below which film shows nothing more. */
const FINEST: number = 1 / (32 * FRAMES);
/**
 * The seconds of a ramp in time constants of the body. Of the cubics that bring a
 * change to zero with no rate at either end, `w` seconds long, this one has the
 * least `c² + (pace c')²` over time: `13 w / 35 + 6 pace² / (5 w)`.
 */
const RAMP: number = Math.sqrt(42 / 13);

/** Film seconds over which mass centres are planned, both ends within it. */
interface ISpan {
  start: number;
  end: number;
  /** Metres that a capture point was outside when it was planned last. */
  outside: number;
  /** Whether the limits of a pose stopped it short of that plan, for the first time since the fault was halved. */
  stopped: boolean;
}

/** What a solve left of some keys. */
interface IAttempt {
  readonly kept: boolean;
  refuse(site: IBodySite): IBodySite.IRefused;
}

/**
 * Prepare the least change over time that keeps every limit of a performance.
 *
 * The change is a curve through keys. An instant that misses a limit becomes a
 * key and is solved by itself, as the least distance from what the curve has
 * there. Nearly every limit reads the pose of one instant only, so keys do not
 * depend on each other. Three limits do more:
 *
 * - The capture point reads the rate of the mass centre. That is a law of one
 *   point, so the mass centre is planned first, over the span around a fault
 *   (`planBodyCentre`). Each key then takes the place that the plan gives it, and
 *   is still solved alone. Where the limits of a pose stop it short, the next plan
 *   knows that this way is closed. It goes on as long as half of the fault goes.
 *   A span too short for a plan takes in as much again on either side.
 * - What a hold leaves free has one value for the whole performance. The worst
 *   instant of the hold decides it, and a later one that fails at that value
 *   decides it anew together with those before.
 * - Where the reference jumps, the change has a value on either side that takes
 *   the jump back, since a body never jumps.
 *
 * Limits are kept at the instants. Where the curvature of a limit says that it
 * peaks past its bound between two of them, the one halfway is read as well, and
 * becomes a key where it misses. Where it misses only the capture point, it binds
 * the plan of the mass centre and stays without a key. That is the exchange
 * method for semi-infinite programs (Hettich and Kortanek, SIAM Review 35, 1993).
 * The rows ask for slightly more than the limit, which lets the exchange end
 * (Mitsos, Global optimization of semi-infinite programs via restriction of the
 * right-hand side, Optimization 60, 2011).
 *
 * Between two keys a held limb takes the rest of the way to its place by its own
 * joints, as playback does, and the limits are read after that. So the curve needs
 * no key to keep a place.
 *
 * A key that has no solution is refused and keeps the change that misses least.
 * The others go on.
 *
 * The work is bounded by the instants. A key keeps the limits of its pose once it
 * is solved, whatever its neighbours do, so it is solved again only for a new
 * plan or a new value of a freedom. Plans halve a fault that starts at metres and
 * ends at a millimetre, and spans double up to the motion. Halfway instants end
 * at `FINEST`.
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
  const from: number = moments[0]!.time, to: number = moments[moments.length - 1]!.time;
  // A single instant leaves no time to change over.
  if (from === to) return null;
  const stride: number = actors.reduce((most, actor) => Math.max(most, actor.stride), 0);
  const pace: number = Math.sqrt(stride / V.length(Gravity.down()));
  const ramp: number = RAMP * pace;
  /**
   * Metres between two neighbouring centres that carry the capture point by half
   * of what a plan keeps to spare, between the nearest instants and between frames.
   */
  const [still, short] = [FINEST, 1 / FRAMES].map((seconds) => Film.FILM_REFINEMENT / 2 * seconds / pace) as [number, number];
  const width: number = actors.reduce((sum, { body }) => sum + body.count, 0);
  const change: Float64Array = new Float64Array(width), rate: Float64Array = new Float64Array(width);
  const changes: readonly Float64Array[] = views(change), rates: readonly Float64Array[] = views(rate);
  const effort = { solves: 0, steps: 0, eliminated: 0, trials: 0, bytes: 0 };
  const sought: ReadonlySet<number> = new Set(props.sought);
  let sites: readonly IBodySite[] = [...new Set(moments.map(({ time }) => time))]
    .map((time) => open(moments.filter((moment) => moment.time === time), false));
  /** The spans that have been planned, increasing in time and apart from each other. They only grow. */
  let spans: readonly ISpan[] = [];
  const keys = prepareBodyKeys({ sites: () => sites, width, pace, ramp, from, to });
  /** The keys that decided each freedom, none before one succeeded. */
  const deciders = new Map<string, readonly IBodySite[]>();

  /** Whether a limb had to be brought to its place by more than film shows. */
  let led: boolean = false;
  for (const site of sites) measure(site);
  // Where the limbs alone make up for the reference, the change is zero and the reading brings them.
  if (!sites.some((site) => asks(site) || misses(site))) return led ? result() : null;
  props.ease();
  for (const site of sites) if (freeOf(site).length) measure(site);
  for (const site of sites) site.idle = !asks(site) && !misses(site);
  for (;;) {
    refresh();
    const picked: readonly IBodySite[] = pickBodySites(sites, asks);
    for (const site of picked) solveOne(site);
    if (picked.length) continue;
    const faulty: readonly ISpan[] = growSpans();
    for (const span of faulty) balance(span);
    if (!faulty.length && !readBetween()) break;
  }
  return result();

  function result(): IBodySolution {
    return { ...keys.store(), choices: freedoms.choices, refusals: joinBodyRefusals(sites),
      effort: { ...effort, instants: sites.reduce((sum, { readings }) => sum + readings.length, 0) } };
  }
  function views(values: Float64Array): Float64Array[] {
    let end: number = 0;
    return actors.map(({ body: { count } }) => values.subarray(end, end += count));
  }
  function open(list: readonly IBodyMoment[], halfway: boolean): IBodySite {
    const { time, jumps } = list[list.length - 1]!;
    return { time, halfway, sought: sought.has(time), jumps: list.length > 1 && jumps.some((jump) => jump) ? jumps : null,
      idle: true, values: null, refused: null, readings: list.map((moment) => ({ moment, stops: [],
        change: new Float64Array(width), rate: new Float64Array(width),
        shares: new Float64Array(0), passed: 0, hurried: 0, stale: true })) };
  }
  function freeOf({ readings }: IBodySite): string[] {
    return [...new Set(readings.flatMap(({ moment }) => moment.free))];
  }
  /**
   * Whether a site needs a solve of its own. One that only moves too fast needs a
   * plan of its mass centre instead. Alone it would step aside at the rate that it
   * has, and the sites beside it would move faster still.
   */
  function asks(site: IBodySite): boolean {
    return !site.refused && ((site.sought && !site.values) || misplaced(site));
  }
  function misses({ readings }: IBodySite): boolean {
    return readings.some(({ passed }) => passed > 0);
  }
  /** Whether a site misses a limit that reads its pose alone. */
  function misplaced({ readings }: IBodySite): boolean {
    return readings.some(({ passed, hurried }) => passed > hurried);
  }
  function within({ start, end }: Pick<ISpan, "start" | "end">, { time }: IBodySite): boolean {
    return start <= time && time <= end;
  }

  /**
   * Read the limits of a site under the curve.
   *
   * @param watch Whether to watch the parts that touch there from now on.
   * @returns Whether one of them was not watched before.
   */
  function measure({ time, readings }: IBodySite, watch: boolean = false): boolean {
    let touched: boolean = false;
    for (const reading of readings) {
      const { moment } = reading;
      keys.read(time, moment.left, change, rate);
      reading.change.set(change);
      reading.rate.set(rate);
      moment.move(changes);
      if (moment.follow(changes, rates)) led = true;
      reading.shares = moment.shares();
      reading.passed = reading.shares.reduce((sum, share) => sum + Number(share > 1), 0);
      reading.hurried = moment.hurried();
      reading.stale = false;
      if (watch && moment.touch()) touched = true;
    }
    return touched;
  }
  /** Read the limits again where the curve or a freedom has altered. */
  function refresh(): void {
    for (const site of sites) if (site.readings.some((reading) => {
      if (reading.stale) return true;
      keys.read(site.time, reading.moment.left, change, rate);
      return change.some((value, i) => value !== reading.change[i]) || rate.some((value, i) => value !== reading.rate[i]);
    })) measure(site);
  }
  /** Keep the keys and the freedoms as they are, for a return to them. */
  function remember(group: readonly IBodySite[]): () => void {
    const values = group.map((site) => site.values?.map((value) => Float64Array.from(value)) ?? null);
    const choices = [...freedoms.choices].map(([id, own]) => [id, Float64Array.from(own)] as const);
    return () => {
      for (const [i, site] of group.entries()) site.values = values[i]!;
      for (const [id, own] of choices) freedoms.choices.get(id)!.set(own);
      keys.lay();
    };
  }
  /** Have every site that reads one of some freedoms read again. */
  function outdate(ids: readonly string[]): void {
    for (const { readings } of sites) for (const reading of readings)
      if (reading.moment.free.some((id) => ids.includes(id))) reading.stale = true;
  }

  /** Make a site a key, or solve a key again after a freedom has altered. */
  function solveOne(site: IBodySite): void {
    // A key found since it was picked may have met it.
    measure(site);
    if (!asks(site)) return;
    // Where the mass centre is planned already, a pose answers for its limits without moving it.
    if (spans.some((span) => within(span, site))) for (const { moment: { centres } } of site.readings)
      for (const centre of centres) if (centre && !centre.aimed()) centre.aim(centre.read().at);
    const ids: readonly string[] = freeOf(site);
    const undecided: readonly string[] = ids.filter((id) => !deciders.has(id));
    const missed: number = worst(site);
    const former = remember([site]);
    const alone: IAttempt = solve([site], undecided);
    if (undecided.length) outdate(undecided);
    if (alone.kept) {
      for (const id of undecided) deciders.set(id, [site]);
      return;
    }
    // The rows still show this attempt. The next one overwrites them.
    const refused: IBodySite.IRefused = alone.refuse(site);
    const others: readonly IBodySite[] = [...new Set(ids.flatMap((id) => deciders.get(id) ?? []))]
      .filter((other) => other !== site && !other.refused);
    if (others.length) {
      const found = remember([site, ...others]);
      former();
      const group: readonly IBodySite[] = [...others, site].sort((a, b) => a.time - b.time);
      const joint: IAttempt = solve(group, ids);
      if (joint.kept) {
        for (const id of ids) deciders.set(id, group);
        outdate(ids);
        return;
      }
      found();
      for (const other of group) measure(other);
    }
    // An unfinished solve may miss more than the curve did before it.
    if (worst(site) > missed) {
      former();
      measure(site);
    }
    site.refused = refused;
  }
  /** Solve some keys apart from all others, with the freedoms that they decide. */
  function solve(group: readonly IBodySite[], free: readonly string[]): IAttempt {
    for (const site of group) keys.insert(site);
    keys.lay();
    const bases = new Map(group.map((site) => [site, site.values!]));
    return descend(group, () => keys.plan(group, bases, free));
  }
  /**
   * Have the spans take in one ramp to each side of every site that moves too
   * fast, and tell those that hold one.
   */
  function growSpans(): ISpan[] {
    const faults: readonly IBodySite[] = sites.filter((site) => !site.refused && misses(site));
    if (!faults.length) return [];
    const joined: ISpan[] = [];
    for (const { start, end } of [...spans, ...faults.map(({ time }) => ({ start: Math.max(from, time - ramp), end: Math.min(to, time + ramp) }))]
      .sort((a, b) => a.start - b.start)) {
      const last: ISpan | undefined = joined[joined.length - 1];
      if (last && start <= last.end) last.end = Math.max(last.end, end);
      else joined.push({ start, end, outside: Infinity, stopped: false });
    }
    // A span that has not grown remembers what its last plan was to mend.
    const known: readonly ISpan[] = spans;
    spans = joined.map((span) => known.find(({ start, end }) => start === span.start && end === span.end) ?? span);
    return spans.filter((span) => faults.some((site) => within(span, site)));
  }
  /**
   * Bring the mass centres of a span to where the feet can hold them, and the
   * poses after them.
   */
  function balance(span: ISpan): void {
    const group: readonly IBodySite[] = sites.filter((site) => within(span, site) && !site.refused);
    const outside: number = farthest(group);
    const halved: boolean = outside <= span.outside / 2;
    let proven: boolean = false;
    // A plan that poses stopped short has one more try, which knows what is closed.
    if (halved || span.stopped) {
      span.outside = Math.min(span.outside, outside);
      span.stopped = false;
      // One that is read halfway binds the plan and needs no pose of its own.
      for (const site of group) if (!site.halfway) keys.insert(site);
      keys.lay();
      for (const site of group) measure(site);
      const plans = actors.flatMap((_, a) => planActor(group, a));
      const barred: boolean = plans.some(({ outcome }) => outcome.termination === "infeasible");
      if (barred && (from < span.start || span.end < to)) {
        const more: number = span.end - span.start;
        span.start = Math.max(from, span.start - more);
        span.end = Math.min(to, span.end + more);
        span.outside = Infinity;
        return;
      }
      // Bounds that contradict each other while every pose is free to follow leave no plan at all.
      proven = barred && plans.every(({ able }) => sites.every((site) => able.includes(site) || site.halfway && !site.values))
        && group.every(({ readings }) => readings.every(({ stops }) => !stops.length));
      const moved = new Set<IBodySite>();
      for (const { a, able, shifts } of plans) for (const [k, site] of able.entries()) for (const { moment } of site.readings) {
        const centre = moment.centres[a]!;
        centre.aim(V.add(centre.read().at, shifts[k]!));
        if (V.length(shifts[k]!) > still) moved.add(site);
      }
      for (const site of moved) if (take(site) && halved) span.stopped = true;
      if (moved.size) return;
    }
    // The poses do not follow the plan any further, or there is none.
    for (const site of group) if (misses(site)) site.refused = unbalanced(site, proven);
  }
  /** Plan the mass centre of one actor over the keys of a span, where its capture point is outside. */
  function planActor(group: readonly IBodySite[], a: number) {
    const readings = group.flatMap(({ readings: own }) => own.flatMap((reading) => {
      const state = reading.moment.centres[a]?.read();
      return state ? [{ reading, state: { ...state, edges: [...state.edges, ...reading.stops.flatMap(({ actor, normal, at }) => actor === a
        ? [{ normal, seconds: 0, beyond: V.dot(normal, V.subtract(state.at, at)) }] : [])] } }] : [];
    }));
    // A body in flight takes its mass centre along its path.
    const able: readonly IBodySite[] = group.filter(({ values, readings: own }) => values && own.every(({ moment }) => moment.centres[a]));
    if (!able.length || !readings.some(({ state }) => state.outside > 0)) return [];
    const { shifts, outcome } = keys.shift(able, readings, stride, allowance());
    count(outcome, able.length);
    return [{ a, able, shifts, outcome }];
  }
  /**
   * Bring the pose of a key to the mass centres that are planned for it, as near
   * as its limits allow.
   *
   * @returns Whether its limits stopped it short.
   */
  function take(site: IBodySite): boolean {
    const former = remember([site]);
    if (!solve([site], []).kept) {
      former();
      measure(site);
    }
    let stopped: boolean = false;
    for (const { moment: { centres }, stops } of site.readings) for (const [actor, centre] of centres.entries()) {
      const place = centre?.aimed();
      if (!centre || !place) continue;
      const { at } = centre.read();
      const left = { ...V.subtract(place, at), y: 0 };
      if (V.length(left) <= short) continue;
      stopped = true;
      stops.push({ actor, normal: V.normalize(left), at });
      centre.aim(at);
    }
    return stopped;
  }
  /** Metres that the capture point of any body is outside at some sites. */
  function farthest(group: readonly IBodySite[]): number {
    return group.reduce((most, { readings }) => readings.reduce((sum, { moment: { centres } }) =>
      centres.reduce((worse, centre) => Math.max(worse, centre?.read().outside ?? 0), sum), most), 0);
  }
  /** Tell by how much the feet cannot hold a body, whose poses are those measured last. */
  function unbalanced(site: IBodySite, proven: boolean): IBodySite.IRefused {
    const outside: number = farthest([site]);
    return { violation: outside * BodyRow.metre, held: [], refusal: { termination: proven ? "infeasible" : "exhausted",
      witness: { task: "balance", filmSecond: site.time, iterations: effort.trials, measured: outside, bound: 0, unit: "m", conflicts: [],
        interval: { start: site.time, end: site.time } } } };
  }
  function worst({ readings }: IBodySite): number {
    return readings.reduce((most, { shares }) => shares.reduce((a, b) => Math.max(a, b), most), 0);
  }
  /** The Newton steps that the next solve may take. */
  function allowance(): number {
    return Math.min(HARDEST, STEPS * effort.solves + HARDEST - effort.steps);
  }
  function count({ steps, trials }: Solve.IConstrainedOutcome, eliminated: number): void {
    ++effort.solves;
    effort.steps += steps;
    effort.eliminated += steps * eliminated;
    effort.trials += trials;
  }
  /**
   * Solve some keys, again as long as parts of bodies touch that it did not watch.
   *
   * @param plan The problem from the keys as they are.
   */
  function descend(group: readonly IBodySite[], plan: () => IBodyPlan): IAttempt {
    let held: ReadonlyMap<IBodySource, Solve.IConstrainedHeld> = group.length > 1 ? new Map() : adopt(group[0]!);
    for (;;) {
      const problem: IBodyPlan = plan();
      const { outcome, groups, values, bytes } = solveBodyKeys({ actors, freedoms, plan: problem, pace, steps: allowance(),
        held: (source) => held.get(source) ?? null });
      effort.bytes = Math.max(effort.bytes, bytes);
      count(outcome, problem.keys.length);
      let at: number = 0;
      for (const site of group) site.values = site.values!.map(() => values[at++]!);
      keys.lay();
      let touched: boolean = false;
      for (const site of group) if (measure(site, true)) touched = true;
      if (touched) {
        held = new Map(groups.flatMap(({ source }, g) => source ? [[source, outcome.held[g]!]] : []));
        continue;
      }
      return { kept: !group.some(misplaced), refuse(site): IBodySite.IRefused {
        const own = groups.flatMap((item, g) => item.time === site.time ? [{ item, held: outcome.held[g]! }] : []);
        return { violation: outcome.violation,
          refusal: bodyRefusal({ termination: outcome.termination, trials: outcome.trials, held: own.map((row) => row.held) }, own.map(({ item }) => item)),
          held: own.flatMap(({ item: { source }, held: force }) => source ? [{ source, held: force }] : []) };
      } };
    }
  }
  /**
   * The forces of the nearest key that was refused, for the rows that a site has
   * in common with it. Such a key starts at a violation that is stationary, and
   * shows that at once. A key that kept its limits has no force to give, since it
   * was held to another change.
   */
  function adopt(site: IBodySite): ReadonlyMap<IBodySource, Solve.IConstrainedHeld> {
    const at: number = sites.indexOf(site);
    const near: readonly IBodySite[] = [sites.slice(0, at).reverse(), sites.slice(at + 1)].flatMap((side) => {
      const next: IBodySite | undefined = side.find(({ values }) => values);
      return next?.refused && !keys.rests(Math.min(site.time, next.time), Math.max(site.time, next.time)) ? [next] : [];
    }).sort((a, b) => Math.abs(a.time - site.time) - Math.abs(b.time - site.time));
    const known = new Map(near.slice(0, 1).flatMap(({ refused }) => refused!.held.map((row) => [signBodySource(row.source), row.held])));
    return new Map(site.readings.flatMap(({ moment }) => moment.sources.flatMap((source) => {
      const held: Solve.IConstrainedHeld | undefined = known.get(signBodySource(source));
      return held ? [[source, held]] : [];
    })));
  }
  /**
   * Read the instants halfway between two where a limit is passed, and tell
   * whether there were any. Beside a refused one the limits stay missed, and
   * nothing is looked for.
   */
  function readBetween(): boolean {
    const list = sites.flatMap((site) => site.readings.map(({ shares, moment: { names } }) => ({ site, time: site.time, shares, names })));
    const added: IBodySite[] = list.flatMap((item, i) => {
      const next = list[i + 1];
      if (!next || next.time - item.time < FINEST || item.site.refused || next.site.refused) return [];
      const before = i > 0 && list[i - 1]!.time < item.time ? list[i - 1]! : null;
      const after = i + 2 < list.length && list[i + 2]!.time > next.time ? list[i + 2]! : null;
      if (peakShare([before, item, next, after]) <= 1) return [];
      const middle: IBodyMoment | null = between((item.time + next.time) / 2);
      return middle ? [open([middle], true)] : [];
    });
    sites = [...sites, ...added].sort((a, b) => a.time - b.time);
    // Whether the reference may be shown at an added instant was not read, so it opens no rest.
    for (const site of added) site.idle = false;
    for (const site of added) measure(site);
    return added.length > 0;
  }
}

/** The columns and the rows of a source by name. Sources with the same name read the same limits. */
function signBodySource(source: IBodySource): string {
  const { kinds } = source.open();
  return [...source.columns.map((column) => `${column.type} ${column.type === "free" ? column.id : column.actor}`),
    ...Array.from(kinds, (_, row) => source.name(row))].join();
}
