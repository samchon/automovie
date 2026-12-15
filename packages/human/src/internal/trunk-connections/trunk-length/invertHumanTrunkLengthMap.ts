import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanPathRunsIdentity } from "../../kinematics/path-runs/humanPathRunsIdentity";

/**
 * Invert a strictly increasing trunk material station map at `targetStationMm`
 * via bisection within `toleranceMm` (`Derived`).
 *
 * @param map Monotonic station map.
 * @param targetStationMm Target station on the person's axis, mm.
 * @param referenceSpanMm Positive reference axis span used to size the initial bracket, mm.
 * @param toleranceMm Stopping bracket tolerance, mm (default `1e-9`).
 * @returns Reference material station `s` satisfying `|map(s) - targetStationMm| <= O(toleranceMm)`.
 */
export function invertHumanTrunkLengthMap(
  map: AutoMovieHumanPathRuns.IMap,
  targetStationMm: number,
  referenceSpanMm: number,
  toleranceMm: number = 1e-9,
): number {
  if (referenceSpanMm <= 0)
    throw new Error("trunk length preimage referenceSpanMm must be positive");
  if (toleranceMm <= 0)
    throw new Error("trunk length preimage toleranceMm must be positive");
  if (map === humanPathRunsIdentity) return targetStationMm;

  let lo: number = Math.min(0, targetStationMm) - referenceSpanMm;
  let hi: number = Math.max(referenceSpanMm, targetStationMm) + referenceSpanMm;
  while (map(lo) > targetStationMm) lo -= referenceSpanMm;
  while (map(hi) < targetStationMm) hi += referenceSpanMm;

  while (hi - lo > toleranceMm) {
    const mid: number = (lo + hi) / 2;
    if (map(mid) < targetStationMm) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
