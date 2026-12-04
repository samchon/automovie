import { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";

import { END } from "./END";

export function preimage(m: AutoMovieHumanPathRuns.IMap, station: number): number {
  if (m === AutoMovieHumanPathRuns.identity) return station;
  let [lo, hi]: [number, number] = [
    Math.min(0, station) - END,
    Math.max(END, station) + END,
  ];
  while (hi - lo > 1e-9) {
    const mid: number = (lo + hi) / 2;
    if (m(mid) < station) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
