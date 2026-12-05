import { AutoMovieEngineMath } from "@automovie/engine";

import { downSiegeClearance } from "./downSiegeClearance";

/*
 * Analytic level-ground support over a complete declared rotation about model
 * -X.
 */
/**
 * Lowest point height over an interval, including interior stationary points.
 */
export function minimumSiegeClearance(
  height: number,
  cosine: number,
  sine: number,
  first: number,
  last: number,
): number {
  if (last < first)
    throw new RangeError("Siege angular support needs an ordered domain");
  const a: number = (first * Math.PI) / 180;
  const b: number = (last * Math.PI) / 180;
  const turn: number = 2 * Math.PI;
  const stationary: number = Math.atan2(sine, cosine) + Math.PI;
  let low: number = Math.min(at(a), at(b));
  if (
    b - a >= turn ||
    Math.ceil((a - stationary) / turn) <= Math.floor((b - stationary) / turn)
  )
    low = Math.min(low, downSiegeClearance(height - up(Math.hypot(cosine, sine))));
  return low;

  /**
   * Outward arithmetic retains the physical zero rather than adding a length
   * margin.
   */
  function at(angle: number): number {
    return downSiegeClearance(
      downSiegeClearance(height + downSiegeClearance(cosine * Math.cos(angle))) +
        downSiegeClearance(sine * Math.sin(angle)),
    );
  }
}

/**
 * Move an amplitude toward the upper representable bound, preserving exact
 * zero.
 */
function up(value: number): number {
  return value === 0 ? 0 : AutoMovieEngineMath.adjacentFloat64(value, true);
}
