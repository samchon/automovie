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
  const rounding: number = planarRounding(joined.flat(), "x", "y");
  const slack: number = 3 * rounding;
  const edges: {
    readonly ring: number;
    readonly from: IRegionCorner;
    readonly to: IRegionCorner;
    readonly left: number;
    readonly right: number;
    readonly low: number;
    readonly high: number;
  }[] = [];
  for (let index: number = 0; index < joined.length; ++index) {
    const ring: IRegionCorner[] = joined[index]!;
    const len: number = ring.length;
    for (let a: number = 0; a < len; ++a) {
      const from: IRegionCorner = ring[a]!;
      const to: IRegionCorner = ring[a + 1 === len ? 0 : a + 1]!;
      edges.push({
        ring: index,
        from,
        to,
        left: from.x < to.x ? from.x : to.x,
        right: from.x > to.x ? from.x : to.x,
        low: from.y < to.y ? from.y : to.y,
        high: from.y > to.y ? from.y : to.y,
      });
    }
  }
  edges.sort((a, b) => a.left - b.left);
  for (let i: number = 0; i < edges.length; ++i) {
    const one = edges[i]!;
    for (let j: number = i + 1; j < edges.length; ++j) {
      const other = edges[j]!;
      if (other.left > one.right + slack) break;
      if (one.ring === other.ring) continue;
      if (other.low > one.high + slack || one.low > other.high + slack) continue;
      const shared: number =
        Number(one.from === other.from || one.from === other.to) +
        Number(one.to === other.from || one.to === other.to);
      if (
        shared === 2 ||
        (shared === 0 &&
          segmentsMeet(one.from, one.to, other.from, other.to, rounding) !== null)
      )
        return null;
    }
  }
  for (let index: number = 1; index < joined.length; ++index) {
    const ring: IRegionCorner[] = joined[index]!;
    const len: number = ring.length;
    for (let a: number = 0; a < len; ++a) {
      const from: IRegionCorner = ring[a]!;
      const to: IRegionCorner = ring[a + 1 === len ? 0 : a + 1]!;
      // Rings that meet in corners only have each side wholly on one side.
      const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
      for (let at: number = 0; at < joined.length; ++at) {
        if (at !== index && placeInRing(middle, joined[at]!) !== (at === 0 ? 1 : -1))
          return null;
      }
    }
  }
  // Each ring and each corner it shares is a link; a link that closes a circle
  // of them encloses a piece of the region apart from the rest.
  const root: Map<number | IRegionCorner, number | IRegionCorner> = new Map();
  const find = (start: number | IRegionCorner): number | IRegionCorner => {
    let node: number | IRegionCorner = start;
    while (true) {
      const above: number | IRegionCorner | undefined = root.get(node);
      if (above === undefined) break;
      node = above;
    }
    let cur: number | IRegionCorner = start;
    while (cur !== node) {
      const next: number | IRegionCorner = root.get(cur)!;
      root.set(cur, node);
      cur = next;
    }
    return node;
  };
  for (let index: number = 0; index < joined.length; ++index) {
    const ring: IRegionCorner[] = joined[index]!;
    for (let c: number = 0; c < ring.length; ++c) {
      const one = find(index);
      const two = find(ring[c]!);
      if (one === two) return null;
      root.set(two, one);
    }
  }
  return joined;
}
