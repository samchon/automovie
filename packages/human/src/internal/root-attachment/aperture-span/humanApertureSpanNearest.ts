import { AutoMovieEngineLoftPoint } from "@automovie/engine";
import type { IAutoMovieLoftChain } from "@automovie/interface";

import { HUMAN_APERTURE_SPAN_TURN } from "./HUMAN_APERTURE_SPAN_TURN";

/**
 * The phase of a chain's section at a station where a cost of its point is
 * least: a scan of the whole section from the guess (two chains need not
 * share a phase convention), then Newton on the cost's slope.
 */
export function humanApertureSpanNearest(
  chain: IAutoMovieLoftChain,
  s: number,
  cost: (x: readonly number[]) => number,
  guess: number,
): number {
  const at: (t: number) => number[] = AutoMovieEngineLoftPoint.sampler(
    chain,
    s,
  );
  function gap(t: number): number {
    return cost(at(t));
  }
  let t: number = guess;
  let least: number = gap(t);
  for (let k: number = -256; k < 256; k++) {
    const u: number = guess + (k * Math.PI) / 256;
    const d: number = gap(u);
    if (d < least) {
      least = d;
      t = u;
    }
  }
  for (let k: number = 0; k < 20; k++) {
    const g0: number = gap(t - HUMAN_APERTURE_SPAN_TURN);
    const g1: number = gap(t);
    const g2: number = gap(t + HUMAN_APERTURE_SPAN_TURN);
    const slope: number = (g2 - g0) / (2 * HUMAN_APERTURE_SPAN_TURN);
    const bend: number = (g2 - 2 * g1 + g0) / (HUMAN_APERTURE_SPAN_TURN * HUMAN_APERTURE_SPAN_TURN);
    if (bend <= 0) break;
    const step: number = Math.max(-0.05, Math.min(0.05, slope / bend));
    t -= step;
    if (Math.abs(step) < 1e-10) break;
  }
  return t;
}
