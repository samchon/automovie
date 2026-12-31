import { beyondPlanarPad } from "./beyondPlanarPad";
import { planarSideOf } from "./planarSideOf";

// Zero denotes boundary, one toggles parity and minus one leaves it unchanged.
export function classifyRayEdge(
  ax: number, ay: number, bx: number, by: number, x: number, y: number, rounding: number,
): -1 | 0 | 1 {
  if (beyondPlanarPad(Math.min(ay, by), y, rounding) ||
      beyondPlanarPad(y, Math.max(ay, by), rounding) ||
      beyondPlanarPad(x, Math.max(ax, bx), rounding)) return -1;
  const upward: boolean = by > y;
  const straddles: boolean = (ay > y) !== upward;
  if (beyondPlanarPad(Math.min(ax, bx), x, rounding)) return straddles ? 1 : -1;
  const side: number = planarSideOf(ax, ay, bx, by, x, y, rounding);
  if (side === 0) return 0;
  return straddles && (side > 0) === upward ? 1 : -1;
}
