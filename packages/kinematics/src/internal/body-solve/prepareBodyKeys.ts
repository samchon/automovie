import { FRAMES } from "./FRAMES";
import { gatherBodyShares } from "./gatherBodyShares";
import type { IBodyCentre } from "./IBodyCentre";
import type { IBodyCurve } from "./IBodyCurve";
import type { IBodyPlan } from "./IBodyPlan";
import type { IBodySite } from "./IBodySite";
import { layBodyCurve } from "./layBodyCurve";
import { planBodyCentre } from "./planBodyCentre";

/**
 * Prepare the curve through the keys of some sites, the problem that solves some
 * of them, and the plan that moves a mass centre at them.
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
  let curve: IBodyCurve;
  let values: readonly Float64Array[] = [];
  /** The site of each control. */
  let owners: readonly IBodySite[] = [];
  lay();

  /** Whether the reference may be shown at a site between two times. */
  function rests(start: number, end: number): boolean {
    return props.sites().some(({ time, idle }) => start < time && time < end && idle);
  }
  /** Lay the curve through the keys as they are now. */
  function lay(): void {
    const controls: IBodyCurve.IControl[] = [];
    const list: Float64Array[] = [];
    const holders: IBodySite[] = [];
    for (const site of props.sites()) if (site.values) {
      const split: boolean = site.values.length > 1;
      for (const [i, value] of site.values.entries()) {
        controls.push({ time: site.time, side: split ? i ? "right" : "left" : null });
        list.push(value);
        holders.push(site);
      }
    }
    values = list;
    owners = holders;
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
  /**
   * Plan some keys by their distance from given changes, each by itself. Each
   * weighs what one film instant weighs.
   */
  function plan(sites: readonly IBodySite[], bases: ReadonlyMap<IBodySite, readonly Float64Array[]>, free: readonly string[]): IBodyPlan {
    const starts = new Map<IBodySite, number>();
    const keys: IBodyPlan.IKey[] = [];
    for (const site of sites) {
      starts.set(site, keys.length);
      for (const [i, base] of bases.get(site)!.entries()) keys.push({ site, base,
        start: site.values![i]!.map((value, k) => value - base[k]!), weight: 1 / (FRAMES * pace) });
    }
    return { keys, free, readings: sites.flatMap((site) => site.readings.map((reading) => ({ reading,
      key: starts.get(site)! + (reading.moment.left ? 0 : site.values!.length - 1),
      sought: site.sought || reading.moment.centres.some((centre) => centre?.aimed()) }))) };
  }
  /**
   * Plan how the mass centre of one actor shifts at some keys, both sides of a
   * jump alike.
   *
   * @param readings Its centre where the plan has to keep it over the feet, at
   *   these keys and between them.
   */
  function shift(sites: readonly IBodySite[], readings: readonly { readonly reading: IBodySite.IReading; readonly state: IBodyCentre.IState }[],
    stride: number, steps: number): ReturnType<typeof planBodyCentre> {
    const order: ReadonlyMap<IBodySite, number> = new Map(sites.map((site, key) => [site, key]));
    return planBodyCentre({ curve, keys: sites.length, keyOf: (control) => order.get(owners[control]!) ?? null, pace, stride, from, to, steps,
      readings: readings.map(({ reading: { moment: { time, left } }, state: { edges } }) => ({ time, left, edges })) });
  }
  return {
    lay, read, insert, plan, shift, rests,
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
