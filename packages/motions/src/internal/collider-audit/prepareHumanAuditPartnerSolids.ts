import { AutoMovieCorePhysics } from "@automovie/core";

import type { IHumanAuditPartnerPlaced } from "./IHumanAuditPartnerPlaced";
import type { IReading } from "./auto-movie-motion-human-audit-tangle-margin/IReading";
import { NANOMETRE } from "./auto-movie-motion-human-audit-tangle-margin/NANOMETRE";

/**
 * A surface probe can miss the interior crossing of two narrow links.
 * Bind their solids on the first overlapping sphere pair and share the
 * signed distance between the two directions at that sample. The travel
 * certificate must cover both the probe and the solid, even on a miss.
 */
export function prepareHumanAuditPartnerSolids(
  one: IHumanAuditPartnerPlaced,
  other: IHumanAuditPartnerPlaced,
) {
  const rows = one.model.parts;
  const columns = other.model.parts;
  const readers = new Map<number, ReturnType<typeof bind>>();
  function bind(i: number, j: number) {
    const pairs = rows[i]!.shapes.flatMap((a) =>
      columns[j]!.shapes.map((b) =>
        AutoMovieCorePhysics.preparePhysicalShapePairDistance(a, b),
      ),
    );
    let last: number = -1;
    let gap: number = Infinity;
    return (sample: number): number => {
      if (last === sample) return gap;
      const first = one.frames[sample]!.placed[i]!.pose;
      const second = other.frames[sample]!.placed[j]!.pose;
      gap = Infinity;
      for (const read of pairs) gap = Math.min(gap, read(first, second, gap));
      last = sample;
      return gap;
    };
  }
  return (sample: number, reverse: boolean, reading: IReading): IReading => {
    if (reading.apart) return reading;
    const { index } = reading;
    const i: number = reverse
      ? index % rows.length
      : Math.floor(index / columns.length);
    const j: number = reverse
      ? Math.floor(index / rows.length)
      : index % columns.length;
    const key: number = i * columns.length + j;
    let read = readers.get(key);
    if (read === undefined) {
      read = bind(i, j);
      readers.set(key, read);
    }
    const gap: number = read(sample);
    const base: number = Math.min(reading.base, gap);
    if (-gap <= Math.max(NANOMETRE, reading.depth))
      return base === reading.base ? reading : { ...reading, base };
    const a = rows[i]!.bone;
    const b = columns[j]!.bone;
    return {
      index,
      base,
      apart: false,
      depth: -gap,
      pair: { a: reverse ? b : a, b: reverse ? a : b, depth: -gap, time: 0 },
    };
  };
}
