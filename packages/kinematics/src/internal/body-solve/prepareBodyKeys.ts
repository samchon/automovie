import { FRAMES } from "./FRAMES";
import { gatherBodyShares } from "./gatherBodyShares";
import type { IBodyCurve } from "./IBodyCurve";
import type { IBodyPlan } from "./IBodyPlan";
import type { IBodySite } from "./IBodySite";
import { layBodyCurve } from "./layBodyCurve";

/**
 * Prepare the curve through the keys of some sites, and the problems that solve
 * some of them.
 *
 * The change is weighed over time as `c² + (pace c')²`. A key weighs what the
 * time around it weighs, and two keys that follow each other weigh the slope
 * between them.
 *
 * @param props.sites All sites, increasing in time. The list may grow.
 * @param props.width The variables of all actors.
 * @param props.pace The time constant of the bodies in seconds.
 * @param props.ramp The seconds in which a change comes or goes.
 */
export function prepareBodyKeys(props: {
  sites(): readonly IBodySite[];
  readonly width: number;
  readonly pace: number;
  readonly ramp: number;
  readonly from: number;
  readonly to: number;
}) {
  const { width, pace, ramp, from, to } = props;
  const zero: Float64Array = new Float64Array(width);
  let curve: IBodyCurve;
  let values: readonly Float64Array[] = [];
  /** The first control of each key. */
  let firsts: ReadonlyMap<IBodySite, number> = new Map();
  lay();

  /** Whether the reference may be shown at a site between two times. */
  function rests(start: number, end: number): boolean {
    return props.sites().some(({ time, idle }) => start < time && time < end && idle);
  }
  /** Lay the curve through the keys as they are now. */
  function lay(): void {
    const controls: IBodyCurve.IControl[] = [];
    const list: Float64Array[] = [];
    const known = new Map<IBodySite, number>();
    for (const site of props.sites()) if (site.values) {
      known.set(site, controls.length);
      const split: boolean = site.values.length > 1;
      for (const [i, value] of site.values.entries()) {
        controls.push({ time: site.time, side: split ? i ? "right" : "left" : null });
        list.push(value);
      }
    }
    values = list;
    firsts = known;
    curve = layBodyCurve({ controls, ramp, from, to, rests });
  }
  /** Fill the change and its rate at a time or at the left limit of it. */
  function read(time: number, left: boolean, change: Float64Array, rate: Float64Array): void {
    gatherBodyShares(curve.read(time, left), values, change, rate);
  }
  /** Make a site without a key one, with the change that the curve has there. */
  function insert(site: IBodySite): void {
    if (site.values) return;
    const sides: readonly boolean[] = site.jumps ? [true, false] : [false];
    site.values = sides.map((left) => {
      const change: Float64Array = new Float64Array(width);
      read(site.time, left, change, new Float64Array(width));
      return change;
    });
  }
  const controlOf = (site: IBodySite, left: boolean): number => firsts.get(site)! + (left ? 0 : site.values!.length - 1);

  /**
   * Plan some keys by their distance from given changes, each by itself. Their
   * rates stay those of the curve.
   */
  function planApart(sites: readonly IBodySite[], bases: ReadonlyMap<IBodySite, readonly Float64Array[]>, free: readonly string[]): IBodyPlan {
    const starts = new Map<IBodySite, number>();
    const keys: IBodyPlan.IKey[] = [];
    for (const site of sites) {
      starts.set(site, keys.length);
      for (const [i, base] of bases.get(site)!.entries()) keys.push({ site, base,
        start: site.values![i]!.map((value, k) => value - base[k]!), weight: 1 / (FRAMES * pace) });
    }
    return { keys, links: [], free, readings: sites.flatMap((site) => site.readings.map((reading) => {
      const { moment: { time, left } } = reading;
      const rate: Float64Array = new Float64Array(width);
      read(time, left, new Float64Array(width), rate);
      return { reading, key: starts.get(site)! + (left ? 0 : site.values!.length - 1), rate, shares: [] };
    })) };
  }
  /** Plan some keys by their changes and the slopes between them, with the rates that they give each other. */
  function planTogether(sites: readonly IBodySite[]): IBodyPlan {
    /** The key of each control that is unknown. */
    const unknown = new Map<number, number>();
    const holders: IBodySite[] = [];
    for (const site of sites) for (const i of site.values!.keys()) {
      unknown.set(firsts.get(site)! + i, holders.length);
      holders.push(site);
    }
    const controls: readonly number[] = [...unknown.keys()];
    const fixed: readonly Float64Array[] = values.map((value, control) => unknown.has(control) ? zero : value);
    const weights: Float64Array = new Float64Array(holders.length);
    const links: IBodyPlan.ILink[] = [];
    const endOf = (control: number | null): number | Float64Array => control === null ? zero : unknown.get(control) ?? values[control]!;
    for (const [i, { time, control }] of curve.nodes.entries()) {
      const next: IBodyCurve.INode | undefined = curve.nodes[i + 1];
      if (!next || next.time === time) continue;
      const seconds: number = next.time - time;
      const before = endOf(control), after = endOf(next.control);
      for (const end of [before, after]) if (typeof end === "number") weights[end]! += seconds / (2 * pace);
      if (typeof before === "number" || typeof after === "number")
        links.push({ time, weight: Math.sqrt(pace / seconds), before, after });
    }
    return { links, free: [],
      keys: controls.map((control, key) => ({ site: holders[key]!, base: zero, start: values[control]!, weight: weights[key]! })),
      readings: sites.flatMap((site) => site.readings.map((reading) => {
        const { moment: { time, left } } = reading;
        const shares = curve.read(time, left);
        const rate: Float64Array = new Float64Array(width);
        gatherBodyShares(shares, fixed, new Float64Array(width), rate);
        return { reading, key: unknown.get(controlOf(site, left))!, rate, shares: shares.flatMap(({ control, rate: weight }) => {
          const key: number | undefined = unknown.get(control);
          return key === undefined ? [] : [{ key, weight }];
        }) };
      })) };
  }
  return {
    lay, read, insert, planApart, planTogether, rests,
    /** The times, the changes and the rates of the nodes, without anything of the search. */
    store(): { times: Float64Array; changes: Float64Array; rates: Float64Array } {
      const { nodes } = curve;
      const changes: Float64Array = new Float64Array(nodes.length * width), rates: Float64Array = new Float64Array(nodes.length * width);
      for (const [n, { control, rate }] of nodes.entries()) {
        if (control !== null) changes.set(values[control]!, n * width);
        for (const { control: other, weight } of rate)
          for (const [i, value] of values[other]!.entries()) rates[n * width + i]! += weight * value;
      }
      return { times: Float64Array.from(nodes, ({ time }) => time), changes, rates };
    },
  };
}
