import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { listSolids } from "../motion-measuring/listSolids";
import type { ISolidUnit } from "./ISolidUnit";

/**
 * Part the solids of a body into units, one for each link that has any.
 *
 * @param named Groups of single solids that something names, by their numbers. A link whose
 * solids are not all in the same ones has a unit for each difference.
 */
export function splitSolids(
  body: number,
  rig: IAutoMovieResolvedRig,
  named: readonly (readonly number[])[],
  pickups?: ReadonlyMap<number, number>,
): readonly ISolidUnit[] {
  const units: Map<string, { readonly link: number; readonly numbers: number[] }> = new Map();
  const all = listSolids(rig);
  const count: Uint32Array | null = named.length === 0 && !pickups
    ? null
    : new Uint32Array(rig.links.length);
  for (const [number, { link }] of all.entries()) {
    if (count !== null) count[link] = count[link]! + 1;
    const group = [link, ...named.flatMap((set, index) => (set.includes(number) ? [index] : []))].join();
    const key = pickups ? group + "/" + (pickups.get(number) ?? "") : group;
    const unit = units.get(key) ?? { link, numbers: [] };
    unit.numbers.push(number);
    units.set(key, unit);
  }
  return [...units.values()].map(({ link, numbers }): ISolidUnit => ({
    body,
    link,
    ...(pickups?.has(numbers[0]!) ? { until: pickups.get(numbers[0]!)! } : {}),
    ...(count !== null && numbers.length < count[link]! ? { split: true } : {}),
    numbers,
    solids: numbers.map((number) => all[number]!.solid),
  }));
}
