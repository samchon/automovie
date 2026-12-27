import { planarRounding } from "../planar-area/planarRounding";
import { placeInRing } from "../planar-outline/placeInRing";
import { segmentsMeet } from "../planar-outline/segmentsMeet";
import type { IRegionCorner } from "./IRegionCorner";
import { joinCloseCorners } from "./joinCloseCorners";

/**
 * Give rings that touch one common corner where they do, as the same object.
 *
 * Returns null when the rings do not bound one region that hangs together: two
 * of them cross or share a side, a hole lies outside the outer ring or inside
 * another hole, or rings touch in a chain that closes and so parts the region.
 */
export function joinTouchingRings(
  rings: readonly (readonly IRegionCorner[])[],
): IRegionCorner[][] | null {
  const joined: IRegionCorner[][] = joinCloseCorners(rings);
  const end = (ring: readonly IRegionCorner[], at: number): IRegionCorner =>
    ring[(at + 1) % ring.length]!;
  const rounding: number = planarRounding(joined.flat(), "x", "y");
  for (const [index, ring] of joined.entries())
    for (const [a, from] of ring.entries()) {
      const to: IRegionCorner = end(ring, a);
      for (const other of joined.slice(index + 1))
        for (const [b, start] of other.entries()) {
          const stop: IRegionCorner = end(other, b);
          const shared: number =
            Number(from === start || from === stop) +
            Number(to === start || to === stop);
          if (
            shared === 2 ||
            (shared === 0 &&
              segmentsMeet(from, to, start, stop, rounding) !== null)
          )
            return null;
        }
      if (index === 0) continue;
      // Rings that meet in corners only have each side wholly on one side.
      const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
      if (
        joined.some(
          (other: IRegionCorner[], at: number): boolean =>
            at !== index && placeInRing(middle, other) !== (at === 0 ? 1 : -1),
        )
      )
        return null;
    }
  // Each ring and each corner it shares is a link; a link that closes a circle
  // of them encloses a piece of the region apart from the rest.
  const root: Map<number | IRegionCorner, number | IRegionCorner> = new Map();
  const find = (node: number | IRegionCorner): number | IRegionCorner => {
    const above: number | IRegionCorner | undefined = root.get(node);
    return above === undefined ? node : find(above);
  };
  for (const [index, ring] of joined.entries())
    for (const corner of ring) {
      const [one, two] = [find(index), find(corner)];
      if (one === two) return null;
      root.set(two, one);
    }
  return joined;
}
