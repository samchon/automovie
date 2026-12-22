import {
  type AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";

import { bodyRefusal } from "./bodyRefusal";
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
 * The Newton steps that a key may take part in, over all its solves.
 *
 * A solve ends by itself where it has converged or where its violation is
 * stationary. This only stops one that does neither. No time stands behind the
 * number, and a count gives the same result on every machine.
 *
 * @reference google-deepmind/mujoco@3.3.2 (Apache-2.0), `src/engine/engine_io.c`, `opt->iterations`: the limit for one
 *   solve of its Newton solver. Here all solves of a key share it.
 */
const BUDGET: number = 100;
/** The bytes that ten seconds of two bodies may take, which one solve must not pass alone. */
const LARGEST: number = 200e6;
/** Seconds between two instants below which film shows nothing more. */
const FINEST: number = 1 / (32 * FRAMES);
/**
 * The seconds of a ramp in time constants of the body. Of the cubics that bring a
 * change to zero with no rate at either end, `w` seconds long, this one has the
 * least `c² + (pace c')²` over time: `13 w / 35 + 6 pace² / (5 w)`.
 */
const RAMP: number = Math.sqrt(42 / 13);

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
 * - The capture point reads the rate of the change. An instant that misses
 *   nothing else is no key of its own: the instants around it are solved together.
 * - What a hold leaves free has one value for the whole performance. The worst
 *   instant of the hold decides it, and a later one that fails at that value
 *   decides it anew together with those before.
 * - Where the reference jumps, the change has a value on either side that takes
 *   the jump back, since a body never jumps.
 *
 * Limits are kept at the instants. Where the curvature of a limit says that it
 * peaks past its bound between two of them, the one halfway is read as well, and
 * becomes a key where it misses. That is the exchange method for semi-infinite
 * programs (Hettich and Kortanek, SIAM Review 35, 1993). The rows ask for slightly
 * more than the limit, which lets the exchange end (Mitsos, Global optimization of
 * semi-infinite programs via restriction of the right-hand side, Optimization 60,
 * 2011).
 *
 * A key that has no solution is refused and keeps the change that misses least.
 * The others go on.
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
  const width: number = actors.reduce((sum, { body }) => sum + body.count, 0);
  const change: Float64Array = new Float64Array(width), rate: Float64Array = new Float64Array(width);
  const changes: readonly Float64Array[] = views(change), rates: readonly Float64Array[] = views(rate);
  const effort = { solves: 0, steps: 0, eliminated: 0, trials: 0, bytes: 0 };
  const sought: ReadonlySet<number> = new Set(props.sought);
  let sites: readonly IBodySite[] = [...new Set(moments.map(({ time }) => time))]
    .map((time) => open(moments.filter((moment) => moment.time === time)));
  const keys = prepareBodyKeys({ sites: () => sites, width, pace, ramp, from, to });
  /** The keys that decided each freedom, none before one succeeded. */
  const deciders = new Map<string, readonly IBodySite[]>();

  for (const site of sites) measure(site);
  if (!sites.some((site) => asks(site) || misses(site))) return null;
  props.ease();
  for (const site of sites) if (freeOf(site).length) measure(site);
  for (const site of sites) site.idle = !asks(site) && !misses(site);
  for (;;) {
    refresh();
    const picked: readonly IBodySite[] = pickBodySites(sites, asks);
    for (const site of picked) solveOne(site);
    if (picked.length) continue;
    const spans = listHurried();
    for (const [start, end] of spans) solveSpan(start, end);
    if (!spans.length && !readBetween()) break;
  }
  return { ...keys.store(), choices: freedoms.choices, refusals: joinBodyRefusals(sites),
    effort: { ...effort, instants: sites.reduce((sum, { readings }) => sum + readings.length, 0) } };

  function views(values: Float64Array): Float64Array[] {
    let end: number = 0;
    return actors.map(({ body: { count } }) => values.subarray(end, end += count));
  }
  function open(list: readonly IBodyMoment[]): IBodySite {
    const { time, jumps } = list[list.length - 1]!;
    return { time, sought: sought.has(time), jumps: list.length > 1 && jumps.some((jump) => jump) ? jumps : null,
      idle: true, values: null, spent: 0, refused: null, readings: list.map((moment) => ({
        moment, paced: moment.sources.some(({ columns }) => columns.some(({ type }) => type === "rate")),
        change: new Float64Array(width), rate: new Float64Array(width),
        shares: new Float64Array(0), passed: 0, hurried: 0, stale: true })) };
  }
  function freeOf({ readings }: IBodySite): string[] {
    return [...new Set(readings.flatMap(({ moment }) => moment.free))];
  }
  /**
   * Whether a site needs a solve of its own. One that only moves too fast needs a
   * solve with those around it. Alone it would step aside at the rate that it
   * has, and the sites beside it would move faster still.
   */
  function asks({ readings, refused, values, sought: wanted }: IBodySite): boolean {
    return !refused && ((wanted && !values) || readings.some(({ passed, hurried }) => passed > hurried));
  }
  function misses({ readings }: IBodySite): boolean {
    return readings.some(({ passed }) => passed > 0);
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
      moment.move(changes, rates);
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
      return change.some((value, i) => value !== reading.change[i]) ||
        (reading.paced && rate.some((value, i) => value !== reading.rate[i]));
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
    const ids: readonly string[] = freeOf(site);
    const undecided: readonly string[] = ids.filter((id) => !deciders.has(id));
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
    }
    site.refused = refused;
  }
  /** Solve some keys apart from all others, with the freedoms that they decide. */
  function solve(group: readonly IBodySite[], free: readonly string[]): IAttempt {
    for (const site of group) keys.insert(site);
    keys.lay();
    const bases = new Map(group.map((site) => [site, site.values!]));
    return descend(group, () => keys.planApart(group, bases, free),
      () => group.every(({ readings }) => readings.every(({ passed, hurried }) => passed === hurried)));
  }
  /** The spans around the sites that move too fast, one ramp to each side and of a bounded length. */
  function listHurried(): (readonly [number, number])[] {
    const faults: readonly number[] = sites.flatMap((site) => !site.refused && misses(site) ? [site.time] : []);
    const runs: [number, number][] = [];
    for (const time of faults) {
      const last = runs[runs.length - 1];
      if (last && time - last[1] <= 2 * ramp) last[1] = time;
      else runs.push([time, time]);
    }
    return runs.flatMap(([start, end]) => {
      const count: number = Math.max(1, Math.ceil((end - start) / (2 * ramp)));
      const core: number = (end - start) / count;
      return new Array(count).fill(0).map((_, i) => [start + i * core - ramp, start + (i + 1) * core + ramp] as const);
    });
  }
  /** Solve every site of a span together, so that the change keeps a rate that the feet can hold. */
  function solveSpan(start: number, end: number): void {
    const group: readonly IBodySite[] = sites.filter(({ time, refused }) => start <= time && time <= end && !refused);
    for (const site of group) if (!site.values) keys.insert(site);
    keys.lay();
    for (const site of group) measure(site);
    const before: number = worst(group);
    const former = remember(group);
    const attempt: IAttempt = descend(group, () => keys.planTogether(group), () => !group.some(misses));
    if (attempt.kept) return;
    const refusals = new Map(group.map((site) => [site, attempt.refuse(site)]));
    if (worst(group) > before) {
      // An unfinished solve may miss more than the keys did before it.
      former();
      for (const site of group) measure(site);
    }
    for (const site of group) if (misses(site)) site.refused = refusals.get(site)!;
  }
  /** The largest share of a limit that some sites reach. */
  function worst(group: readonly IBodySite[]): number {
    return group.reduce((sum, { readings }) => readings.reduce((most, { shares }) => shares.reduce((a, b) => Math.max(a, b), most), sum), 0);
  }
  /**
   * Solve some keys, again as long as parts of bodies touch that it did not watch.
   *
   * @param plan The problem from the keys as they are.
   * @param kept Whether the keys keep what they were solved for.
   */
  function descend(group: readonly IBodySite[], plan: () => IBodyPlan, kept: () => boolean): IAttempt {
    let held: ReadonlyMap<IBodySource, Solve.IConstrainedHeld> = group.length > 1 ? new Map() : adopt(group[0]!);
    for (;;) {
      const problem: IBodyPlan = plan();
      const steps: number = group.reduce((least, { spent }) => Math.min(least, BUDGET - spent), BUDGET);
      const result = solveBodyKeys({ actors, freedoms, plan: problem, pace, steps: Math.max(0, steps), largest: LARGEST,
        held: (source) => held.get(source) ?? null });
      effort.bytes = Math.max(effort.bytes, result.bytes);
      if (result.type === "large") {
        for (const site of group) measure(site);
        return { kept: false, refuse: () => ({ violation: Infinity, held: [], refusal: { termination: "exhausted", witness: {
          task: `${actors.length} joined bodies at ${problem.readings.length} instants`, iterations: 0,
          measured: result.bytes / 1e6, bound: LARGEST / 1e6, unit: "MB" } } }) };
      }
      const { outcome, groups, values } = result;
      ++effort.solves;
      effort.steps += outcome.steps;
      effort.eliminated += outcome.steps * problem.keys.length;
      effort.trials += outcome.trials;
      let at: number = 0;
      for (const site of group) {
        // A solve that takes no step still costs its reading.
        site.spent += Math.max(1, outcome.steps);
        site.values = site.values!.map(() => values[at++]!);
      }
      keys.lay();
      let touched: boolean = false;
      for (const site of group) if (measure(site, true)) touched = true;
      if (touched && group.every(({ spent }) => spent < BUDGET)) {
        held = new Map(groups.flatMap(({ source }, g) => source ? [[source, outcome.held[g]!]] : []));
        continue;
      }
      return { kept: kept(), refuse(site): IBodySite.IRefused {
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
  /** Read the instants halfway between two where a limit is passed, and tell whether there were any. */
  function readBetween(): boolean {
    const list = sites.flatMap((site) => site.readings.map(({ shares }) => ({ site, time: site.time, shares })));
    const added: IBodySite[] = list.flatMap((item, i) => {
      const next = list[i + 1];
      if (!next || next.time - item.time < FINEST || (item.site.refused && next.site.refused)) return [];
      const before = i > 0 && list[i - 1]!.time < item.time ? list[i - 1]! : null;
      const after = i + 2 < list.length && list[i + 2]!.time > next.time ? list[i + 2]! : null;
      if (peakShare([before, item, next, after]) <= 1) return [];
      const middle: IBodyMoment | null = between((item.time + next.time) / 2);
      return middle ? [open([middle])] : [];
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
