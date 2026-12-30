import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";

/** Lay a ball around the box of the first node. */
export function encloseSurfaceGapNodes(
  nodes: Float64Array,
): Pick<ISurfaceGapBody, "centre" | "reach"> {
  const centre: Float64Array = new Float64Array(3);
  // Measure both sides of the stored midpoint. One can be a full
  // ulp farther away when the two box endpoints are adjacent.
  const reach = hypotBinary64(span(0), span(1), span(2));
  return { centre, reach: reach === 0 ? 0 : reach + 8 * (Number.EPSILON * reach + Number.MIN_VALUE) };

  function span(axis: number): number {
    const low = nodes[axis]!, high = nodes[3 + axis]!;
    if (low === -Infinity || high === Infinity) return Infinity;
    const sum = low + high;
    const middle = Math.abs(sum) <= Number.MAX_VALUE ? sum / 2 : low / 2 + high / 2;
    centre[axis] = middle;
    return Math.max(high - middle, middle - low);
  }
}
