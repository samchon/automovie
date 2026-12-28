import { powBinary64 } from "../binary64/binary64Operations";
import type { ICircleArc } from "./ICircleArc";
import { circleArc } from "./circleArc";

/**
 * Find the fewest quarter-circle cubic arcs whose radial miss is at most `permitted`.
 *
 * Since `miss = (2 / 27) sin⁶(q) / cos²(q) > (2 / 27) q⁶` for every `q = π / (8 * arcs) > 0`,
 * inverting the leading term gives a lower bound that never overshoots the exact count.
 */
export function selectCircleArc(
  permitted: number,
  observe?: () => void,
): { readonly arcs: number; readonly arc: ICircleArc } {
  const qBound: number = powBinary64((27 * permitted) / 2, 1 / 6);
  let arcs: number =
    qBound > 0 ? Math.max(1, Math.floor(Math.PI / (8 * qBound))) : 1;
  let arc: ICircleArc = circleArc(arcs);
  observe?.();
  while (arc.miss > permitted) {
    ++arcs;
    arc = circleArc(arcs);
    observe?.();
  }
  return { arcs, arc };
}
