/** Locate a cut on the requested side, snapping to an adjacent interior knot. */
export function locateCut(times: Float64Array, t: number, side: "floor" | "ceil"): number {
  let lo = 0;
  let hi = times.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (side === "floor" ? times[mid]! <= t : times[mid]! < t) lo = mid;
    else hi = mid;
  }
  return side === "floor" ? lo : hi;
}
