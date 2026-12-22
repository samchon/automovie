import type { AutoMovieHumanLimb, IAutoMovieMotionInterval, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IWearTie } from "../human-dressing/IWearTie";
import { BODY_LIMBS } from "./BODY_LIMBS";
import { FRAMES } from "./FRAMES";
import type { IBodyMember } from "./IBodyMember";
import { touchingBodies } from "./touchingBodies";

/** What tells which other bodies a body has to do with. */
type IHolder = Pick<IBodyMember, "id" | "supports" | "terms" | "material" | "read"> & { readonly events: readonly number[] };

const LIMBS = Object.keys(BODY_LIMBS) as AutoMovieHumanLimb[];

/**
 * Join the bodies of which one carries a hold or the weight of the other, those
 * that are tied together and those that come near each other.
 *
 * What carries a hold changes only where something begins or ends, so each event
 * and one instant between two of them tell it. Bodies joined at any time are
 * solved together over the whole motion.
 *
 * @returns The names in each group, in the order in which they were given. A
 *   body that only carries is named as well.
 */
export function groupBodies(
  holders: readonly IHolder[],
  { start, end }: IAutoMovieMotionInterval,
  ties: readonly IWearTie[],
): string[][] {
  const groups = new Map<string, string[]>();
  const group = (id: string): string[] => {
    const known: string[] = groups.get(id) ?? [id];
    groups.set(id, known);
    return known;
  };
  function join(first: string, second: string): void {
    const kept: string[] = group(first), merged: string[] = group(second);
    if (kept === merged) return;
    kept.push(...merged);
    for (const id of merged) groups.set(id, kept);
  }
  for (const { id, supports, terms, events } of holders) {
    group(id);
    for (const item of supports.terms) if (item.terms.on) join(id, item.terms.on.performer);
    for (const load of supports.loads) if ("performer" in load) join(id, load.performer);
    for (const instant of between([start, ...events, end], { start, end })) {
      for (const limb of LIMBS) {
        const on = terms(limb, instant)?.on;
        if (on) join(id, on.performer);
      }
      for (const pin of supports.pins) {
        if (pin.start > instant.filmSecond || instant.filmSecond > pin.end) continue;
        const on = pin.at(instant)?.terms?.on;
        if (on) join(id, on.performer);
      }
    }
  }
  for (const { from, to } of ties) join(from.performer, to.performer);
  if (holders.length > 1) {
    const instants: Reader.IInstant[] = between([start, ...holders.flatMap(({ events }) => events), end], { start, end });
    for (let frame: number = Math.ceil(start * FRAMES); frame / FRAMES < end; ++frame) instants.push({ filmSecond: frame / FRAMES });
    touchingBodies(holders, instants, { join, joined: (first, second) => group(first) === group(second) });
  }
  return [...new Set(groups.values())];
}

/** Both sides of each event of a span, and one instant between two of them. */
function between(events: readonly number[], { start, end }: IAutoMovieMotionInterval): Reader.IInstant[] {
  const times: readonly number[] = [...new Set(events)].filter((time) => start <= time && time <= end).sort((a, b) => a - b);
  return times.flatMap((time, i): Reader.IInstant[] => [
    ...time === start ? [] : [{ filmSecond: time, side: "left" as const }],
    ...time === end ? [] : [{ filmSecond: time, side: "right" as const }, { filmSecond: (time + times[i + 1]!) / 2 }],
  ]);
}
