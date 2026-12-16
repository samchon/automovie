import type { IHumanTrunkLengthParams } from "./IHumanTrunkLengthParams";
import { prepareHumanTrunkMove } from "./prepareHumanTrunkMove";

/**
 * Evaluate the unit trunk-length covariation move `T(s)` and its first two
 * derivatives at reference station `stationMm`: identically 0 below
 * `hipStationMm - windowMm` (rigid pelvis) and identically 1 above
 * `suprasternaleStationMm + windowMm` (rigid upper thorax translation), with
 * C2 rounded slope changes across each anthropometric anchor (`Derived` C2
 * piecewise-linear rounding of `Source` regression slopes).
 */
export function evaluateHumanTrunkMove(
  stationMm: number,
  params: Pick<
    IHumanTrunkLengthParams,
    "hipStationMm" | "suprasternaleStationMm" | "windowMm" | "anchors"
  >,
): [number, number, number] {
  return prepareHumanTrunkMove(params)(stationMm);
}
