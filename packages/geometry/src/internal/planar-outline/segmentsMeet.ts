import type { PlanarPoint } from "./PlanarPoint";
import { beyondPlanarPad } from "./beyondPlanarPad";
import { planarCoordinate } from "./planarCoordinate";
import { planarSideOf } from "./planarSideOf";

/**
 * How two closed segments meet: `cross` where each passes the other inside both, `touch`
 * where an end of one lies on the other, a shared stretch included, and `null` where they
 * stay apart. Two that cross by their exact coordinates never count as apart.
 *
 * @param rounding How far each coordinate may be off.
 */
export function segmentsMeet(
  a: PlanarPoint, b: PlanarPoint, c: PlanarPoint, d: PlanarPoint, rounding: number = 0,
): "cross" | "touch" | null {
  const ax: number = planarCoordinate(a, 0);
  const bx: number = planarCoordinate(b, 0);
  const cx: number = planarCoordinate(c, 0);
  const dx: number = planarCoordinate(d, 0);
  if (apart(ax, bx, cx, dx)) return null;
  const ay: number = planarCoordinate(a, 1);
  const by: number = planarCoordinate(b, 1);
  const cy: number = planarCoordinate(c, 1);
  const dy: number = planarCoordinate(d, 1);
  if (apart(ay, by, cy, dy)) return null;

  const sa: number = planarSideOf(cx, cy, dx, dy, ax, ay, rounding);
  if (sa === 0 && within(ax, cx, dx) && within(ay, cy, dy)) return "touch";
  const sb: number = planarSideOf(cx, cy, dx, dy, bx, by, rounding);
  if (sb === 0 && within(bx, cx, dx) && within(by, cy, dy)) return "touch";
  const sc: number = planarSideOf(ax, ay, bx, by, cx, cy, rounding);
  if (sc === 0 && within(cx, ax, bx) && within(cy, ay, by)) return "touch";
  const sd: number = planarSideOf(ax, ay, bx, by, dx, dy, rounding);
  if (sd === 0 && within(dx, ax, bx) && within(dy, ay, by)) return "touch";
  if (sa * sb < 0 && sc * sd < 0) return "cross";
  // Only zero signs inside the band can have lost an exact crossing.
  if (rounding <= 0 || sa * sb > 0 || sc * sd > 0) return null;
  return (sa || planarSideOf(cx, cy, dx, dy, ax, ay, 0)) *
    (sb || planarSideOf(cx, cy, dx, dy, bx, by, 0)) < 0 &&
    (sc || planarSideOf(ax, ay, bx, by, cx, cy, 0)) *
    (sd || planarSideOf(ax, ay, bx, by, dx, dy, 0)) < 0 ? "cross" : null;

  function apart(p: number, q: number, r: number, s: number): boolean {
    return beyondPlanarPad(Math.min(p, q), Math.max(r, s), rounding) ||
      beyondPlanarPad(Math.min(r, s), Math.max(p, q), rounding);
  }
  function within(p: number, u: number, v: number): boolean {
    return !beyondPlanarPad(Math.min(u, v), p, rounding) && !beyondPlanarPad(p, Math.max(u, v), rounding);
  }
}
