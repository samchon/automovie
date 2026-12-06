import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

import { STEP } from "./STEP";

/**
 * The terminal angle at or below the material's fall that leaves both hands
 * the audit skin's distance from the partner. Probe upward from the preferred
 * angle, then refine the first crossing bracket.
 * Parameter limit: The angle permitted by the medal and chest, in degrees.
 * Parameter gap: The smaller of the hands' signed clearances at the angle, in
 * metres.
 * Returns: The admitted terminal angle, or undefined when no bracket clears.
 */
export function settledFall(
  limit: number,
  gap: (degrees: number) => number,
): number | undefined {
  function clear(degrees: number): boolean {
    return gap(degrees) >= AutoMovieEngineFilmTolerance.SELF;
  }
  if (clear(limit)) return limit;
  let off: number = Math.max(0, limit - STEP);
  while (off > 0 && !clear(off)) off = Math.max(0, off - STEP);
  if (!clear(off)) return undefined;
  let on: number = Math.min(limit, off + STEP);
  for (let i: number = 0; i < 40; ++i) {
    const mid: number = (off + on) / 2;
    if (clear(mid)) off = mid;
    else on = mid;
  }
  return off;
}
