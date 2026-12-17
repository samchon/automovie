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
  if (!Number.isFinite(targetStationMm))
    throw new RangeError("trunk length preimage target must be finite");
  if (!(referenceSpanMm > 0 && Number.isFinite(referenceSpanMm)))
    throw new Error("trunk length preimage referenceSpanMm must be positive");
  if (!(toleranceMm > 0 && Number.isFinite(toleranceMm)))
    throw new Error("trunk length preimage toleranceMm must be positive");
  if (map === humanPathRunsIdentity) return targetStationMm;

  function read(station: number): number {
    if (!Number.isFinite(station))
      throw new RangeError("Cannot bracket trunk length preimage.");
    const value: number = map(station);
    if (!Number.isFinite(value))
      throw new RangeError("Non-finite trunk length map.");
    return value;
  }
  let lo: number = Math.min(0, targetStationMm) - referenceSpanMm;
  let hi: number = Math.max(referenceSpanMm, targetStationMm) + referenceSpanMm;
  // Expand geometrically. No fixed step can pass a floating-point plateau
  // once its magnitude is smaller than the local spacing of stations.
  while (read(lo) > targetStationMm) lo *= 2;
  while (read(hi) < targetStationMm) hi *= 2;

  while (hi - lo > toleranceMm) {
    const mid: number = lo / 2 + hi / 2;
    if (mid === hi || mid === lo)
      throw new RangeError("Trunk station precision cannot meet tolerance.");
    const value: number = read(mid);
    if (value === targetStationMm) return mid;
    if (value < targetStationMm) lo = mid;
    else hi = mid;
  }
  return lo / 2 + hi / 2;
}
