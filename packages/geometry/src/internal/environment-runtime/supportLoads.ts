import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IBorneThing } from "./IBorneThing";

/**
 * Tell which supports bear more than they state.
 *
 * A thing weighs its own mass and its part of what lies on it, and gives an even part of
 * that to each of its supports. The sum is a least weight: a thing without a mass adds
 * nothing, and one under a box of its extent presses on no larger area than that.
 */
export function supportLoads(
  things: ReadonlyMap<string, IBorneThing>,
): EnvironmentFault[] {
  const weights = new Map<string, number>();
  const pending = new Set<string>();
  const faults: EnvironmentFault[] = [];
  const upon = new Map<string, { at: IBorneThing.IBearer["at"]; most: number; weight: number }>();
  /** What lies on each thing, once for each of its supports there. */
  const borne = new Map<string, string[]>();
  for (const [id, { bearers }] of things) for (const { host } of bearers) if (
    host !==
    null
  ) {
    const row = borne.get(host);
    if (row) row.push(id);
    else borne.set(host, [id]);
  }
  for (const [id, { bearers, area }] of things) for (const bearer of bearers) {
    const weight: number = weigh(id) / bearers.length;
    if (bearer.most !== null) {
      const row = upon.get(bearer.id);
      if (row) row.weight += weight;
      else upon.set(bearer.id, { at: bearer.at, most: bearer.most, weight });
    }
    if (bearer.pressure !== null && weight > bearer.pressure * area)
      faults.push(new EnvironmentFault(bearer.at,
        `It presses with ${weight / area} N on a square metre of ${bearer.id}, which bears ${bearer.pressure} N`,
        undefined, "Lay it on a larger foot, or on another support", weight / area));
  }
  for (const [id, { at, most, weight }] of upon) if (weight > most)
    faults.push(new EnvironmentFault(at, `What lies on ${id} weighs ${weight} N, and it bears ${most} N`,
      undefined, "Lay less on it, or raise what it bears", weight));
  return faults;

  function weigh(id: string): number {
    const known: number | undefined = weights.get(id);
    if (known !== undefined) return known;
    // Things that bear each other in a ring have a finding of their own.
    if (pending.has(id)) return 0;
    pending.add(id);
    let weight: number = things.get(id)!.mass * STANDARD_GRAVITY;
    for (const other of borne.get(id) ??
      [])
      weight +=
      weigh(other) / things.get(other)!.bearers.length;
    pending.delete(id);
    weights.set(id, weight);
    return weight;
  }
}
