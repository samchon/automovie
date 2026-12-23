import { HUMAN_HAIR_WAYS as WAYS } from "./HUMAN_HAIR_WAYS";
import type { IHumanHairLead } from "./IHumanHairLead";

/**
 * Distance from a place of the scalp to a lock: to its root, or to its whole way
 * when hair joins it along the way.
 *
 * @returns Chord of the unit head, and where along the way it was met, zero to one.
 */
export function measureHumanHairWay(
  lead: Pick<IHumanHairLead, "root" | "row" | "ways">,
  at: ArrayLike<number>,
): { readonly distance: number; readonly along: number } {
  const { root, ways }: typeof lead = lead;
  if (!lead.row)
    return { distance: Math.hypot(at[0]! - root[0]!, at[1]! - root[1]!, at[2]! - root[2]!), along: 0 };
  let distance: number = Infinity;
  let along: number = 0;
  for (let k: number = 1; k < WAYS; ++k) {
    const a: number = 4 * k - 4;
    let dot: number = 0;
    let size: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      const way: number = ways[a + 4 + axis]! - ways[a + axis]!;
      dot += way * (at[axis]! - ways[a + axis]!);
      size += way * way;
    }
    const t: number = size === 0 ? 0 : Math.min(1, Math.max(0, dot / size));
    const gap: number = Math.hypot(
      at[0]! - ways[a]! - t * (ways[a + 4]! - ways[a]!),
      at[1]! - ways[a + 1]! - t * (ways[a + 5]! - ways[a + 1]!),
      at[2]! - ways[a + 2]! - t * (ways[a + 6]! - ways[a + 2]!),
    );
    if (gap >= distance) continue;
    distance = gap;
    along = (k - 1 + t) / (WAYS - 1);
  }
  return { distance, along };
}
