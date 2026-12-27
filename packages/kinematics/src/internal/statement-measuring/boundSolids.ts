import type { IAskedRange } from "./IAskedRange";
import type { IComparedRow } from "./IComparedRow";
import type { ISolidGap } from "./ISolidGap";

/**
 * Turn distances into rows.
 *
 * Without an asked range each pair keeps its own gap. With one, no pair may come nearer than
 * its least value, and only the nearest one has to come as near as its greatest value,
 * because the distance of two bodies is that of their nearest solids.
 *
 * @param gaps The gap of each pair, by the number of the pair.
 * @param slack Metres that are added to every least distance.
 */
export function boundSolids(
  solids: readonly ISolidGap[],
  gaps: (pair: number) => number,
  asked: IAskedRange | null,
  slack: number,
  tolerance: number,
): readonly IComparedRow[] {
  if (asked && solids[0]?.inner !== undefined) {
    // Match the motion reading: the best enclosure of each inner link, then
    // the least of those clearances. Equal candidates keep declaration order.
    const best = new Map<number, ISolidGap>();
    for (const solid of solids) {
      const before = best.get(solid.inner!);
      if (!before || before.distance < solid.distance)
        best.set(solid.inner!, solid);
    }
    solids = [...best.values()];
  }
  const nearest: number = solids.reduce(
    (least: number, { distance }: ISolidGap): number =>
      Math.min(least, distance),
    Infinity,
  );
  const chosen: number = solids.findIndex(
    ({ distance }) => distance === nearest,
  );
  return solids.map((
    { pair, distance, change, drifts },
    index: number,
  ): IComparedRow => {
    const range: IAskedRange = asked ?? { least: gaps(pair), most: Infinity, leastRate: 0, mostRate: 0 };
    const most: number = index === chosen ? range.most : Infinity;
    return {
      // A wish that leaves less room than the slack is met at its greatest value.
      part: null, pair, value: distance, unit: "m", asked: { ...range, least: Math.min(range.least + slack, Math.max(range.least, most)), most }, tolerance, change, drifts,
    };
  });
}
