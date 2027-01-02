import type { IAskedRange } from "./IAskedRange";
import type { IComparedRow } from "./IComparedRow";
import type { ISolidGap } from "./ISolidGap";
import { nearerGap } from "./nearerGap";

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
      if (!before || nearerGap(before, solid))
        best.set(solid.inner!, solid);
    }
    solids = [...best.values()];
  }
  let chosen = 0;
  for (let i = 1; i < solids.length; ++i)
    if (nearerGap(solids[i]!, solids[chosen]!)) chosen = i;
  return solids.map((
    { pair, distance, reading, change, drifts, indices },
    index: number,
  ): IComparedRow => {
    const range: IAskedRange = asked ?? { least: gaps(pair), most: Infinity, leastRate: 0, mostRate: 0 };
    const most: number = index === chosen ? range.most : Infinity;
    return {
      // A wish that leaves less room than the slack is met at its greatest value.
      ...(reading && { reading }),
      part: null, pair, value: distance, unit: "m", asked: { ...range, least: Math.min(range.least + slack, Math.max(range.least, most)), most }, tolerance, change, drifts,
      // Unprojected columns stay at positive zero after scaling by this row's tolerance.
      ...(indices !== undefined && typeof tolerance === "number" && tolerance > 0 && { active: indices }),
    };
  });
}
