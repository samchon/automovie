import { humanPathRunsRounded } from "../../kinematics/path-runs/humanPathRunsRounded";
import type { IHumanTrunkLengthAnchor } from "./IHumanTrunkLengthAnchor";
import type { IHumanTrunkLengthParams } from "./IHumanTrunkLengthParams";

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
  const run: number = params.suprasternaleStationMm - params.hipStationMm;
  if (run <= 0)
    throw new Error("trunk length suprasternaleStationMm must exceed hipStationMm");
  if (params.windowMm <= 0)
    throw new Error("trunk length windowMm must be positive");

  const corners: number[] = [
    params.hipStationMm,
    ...params.anchors.map(
      (anchor: IHumanTrunkLengthAnchor): number =>
        params.hipStationMm + anchor.share * run,
    ),
    params.suprasternaleStationMm,
  ];
  const moves: number[] = [
    0,
    ...params.anchors.map((anchor: IHumanTrunkLengthAnchor): number => anchor.slope),
    1,
  ];
  for (let k: number = 1; k < corners.length; ++k)
    if (corners[k]! <= corners[k - 1]!)
      throw new Error("trunk length anchor corners must be strictly increasing");

  const out: [number, number, number] = [0, 0, 0];
  let before: number = 0;
  for (let k: number = 0; k < corners.length; ++k) {
    const after: number =
      k + 1 < corners.length
        ? (moves[k + 1]! - moves[k]!) / (corners[k + 1]! - corners[k]!)
        : 0;
    const r: [number, number, number] = humanPathRunsRounded(
      stationMm,
      corners[k]!,
      params.windowMm,
    );
    out[0] += (after - before) * r[0];
    out[1] += (after - before) * r[1];
    out[2] += (after - before) * r[2];
    before = after;
  }
  return out;
}
