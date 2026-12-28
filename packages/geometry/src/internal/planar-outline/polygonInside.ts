import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarRounding } from "../planar-area/planarRounding";
import { placeInRing } from "./placeInRing";
import { pointOnSegment } from "./pointOnSegment";
import { segmentsMeet } from "./segmentsMeet";

export function polygonInside(
  inner: readonly IAutoMovieVector2[],
  outer: readonly IAutoMovieVector2[],
): boolean {
  const rounding: number = planarRounding([...inner, ...outer], "x", "y");
  const slack: number = 3 * rounding;
  let oMinX: number = Infinity;
  let oMaxX: number = -Infinity;
  let oMinY: number = Infinity;
  let oMaxY: number = -Infinity;
  for (let i: number = 0; i < outer.length; ++i) {
    const p: IAutoMovieVector2 = outer[i]!;
    if (p.x < oMinX) oMinX = p.x;
    if (p.x > oMaxX) oMaxX = p.x;
    if (p.y < oMinY) oMinY = p.y;
    if (p.y > oMaxY) oMaxY = p.y;
  }
  for (let i: number = 0; i < inner.length; ++i) {
    const point: IAutoMovieVector2 = inner[i]!;
    if (
      point.x < oMinX - slack ||
      point.x > oMaxX + slack ||
      point.y < oMinY - slack ||
      point.y > oMaxY + slack ||
      placeInRing(point, outer, rounding) < 0
    )
      return false;
  }
  const outerEdges = outer
    .map((from, idx) => {
      const to: IAutoMovieVector2 = outer[(idx + 1) % outer.length]!;
      return {
        from,
        to,
        left: Math.min(from.x, to.x),
        right: Math.max(from.x, to.x),
        low: Math.min(from.y, to.y),
        high: Math.max(from.y, to.y),
      };
    })
    .sort((a, b) => a.left - b.left);
  const outerMaxRight: Float64Array = new Float64Array(outerEdges.length);
  let runRight: number = -Infinity;
  for (let i: number = 0; i < outerEdges.length; ++i) {
    const r: number = outerEdges[i]!.right;
    if (r > runRight) runRight = r;
    outerMaxRight[i] = runRight;
  }

  for (let index: number = 0; index < inner.length; ++index) {
    const from: IAutoMovieVector2 = inner[index]!;
    const to: IAutoMovieVector2 = inner[(index + 1) % inner.length]!;
    const eLeft: number = Math.min(from.x, to.x) - slack;
    const eRight: number = Math.max(from.x, to.x) + slack;
    const eLow: number = Math.min(from.y, to.y) - slack;
    const eHigh: number = Math.max(from.y, to.y) + slack;
    const axis: "x" | "y" =
      Math.abs(to.x - from.x) >= Math.abs(to.y - from.y) ? "x" : "y";
    const delta: number = to[axis] - from[axis];
    const contacts: number[] = [0, 1];
    // Binary-search upper bound on left <= eRight; walk downward while prefix max right >= eLeft.
    let lo: number = 0;
    let hi: number = outerEdges.length;
    while (lo < hi) {
      const mid: number = (lo + hi) >> 1;
      if (outerEdges[mid]!.left <= eRight) lo = mid + 1;
      else hi = mid;
    }
    for (let k: number = lo - 1; k >= 0; --k) {
      if (outerMaxRight[k]! < eLeft) break;
      const oe = outerEdges[k]!;
      if (oe.right < eLeft || oe.low > eHigh || oe.high < eLow) continue;
      if (segmentsMeet(from, to, oe.from, oe.to, rounding) === "cross")
        return false;
      const point: IAutoMovieVector2 = oe.from;
      if (
        delta !== 0 &&
        point.x >= eLeft &&
        point.x <= eRight &&
        point.y >= eLow &&
        point.y <= eHigh &&
        pointOnSegment(point, from, to, rounding)
      ) {
        const parameter: number = (point[axis] - from[axis]) / delta;
        if (parameter > 0 && parameter < 1) contacts.push(parameter);
      }
    }
    contacts.sort((left: number, right: number): number => left - right);
    for (let contact: number = 1; contact < contacts.length; ++contact) {
      if (contacts[contact] === contacts[contact - 1]) continue;
      const parameter: number =
        (contacts[contact]! + contacts[contact - 1]!) / 2;
      if (
        placeInRing(
          {
            x: from.x + parameter * (to.x - from.x),
            y: from.y + parameter * (to.y - from.y),
          },
          outer,
          rounding,
        ) < 0
      )
        return false;
    }
  }
  return true;
}
