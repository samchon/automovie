import { PROBES } from "../loft/engineLoftStations/PROBES";

/** Only an identical angular argument may reuse a loft bisection sample. */
export function constructionProbeIndex(v: number): number {
  const k = Math.round((v * PROBES) / (2 * Math.PI));
  return k >= 0 && k < PROBES && Object.is(v, (2 * Math.PI * k) / PROBES)
    ? k
    : -1;
}
