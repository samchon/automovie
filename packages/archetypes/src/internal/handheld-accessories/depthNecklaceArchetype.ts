import { AutoMovieEngineGeometry } from "@automovie/engine";

/** Find the front-to-back half-axis for a circular or deeper ellipse. */
export function depthNecklaceArchetype(length: number, b: number): number {
  function perimeter(a: number): number {
    return AutoMovieEngineGeometry.ellipsePerimeterRamanujan1(a, b);
  }
  if (length <= perimeter(b)) return b;
  let lo: number = b;
  let hi: number = length;
  for (let i: number = 0; i < 60; ++i) {
    const mid: number = (lo + hi) / 2;
    if (perimeter(mid) < length) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
