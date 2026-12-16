import { humanPathRunsRounded } from "../../kinematics/path-runs/humanPathRunsRounded";
import type { IHumanTrunkLengthParams } from "./IHumanTrunkLengthParams";

/**
 * Prepare the changes of slope at projected anatomical landmarks once.
 * A weighted sum of rounded hinges then gives the material displacement
 * and its first two derivatives for any query on this axis.
 */
export function prepareHumanTrunkMove(
  params: Pick<
    IHumanTrunkLengthParams,
    "hipStationMm" | "suprasternaleStationMm" | "windowMm" | "anchors"
  >,
): (stationMm: number) => [number, number, number] {
  const { hipStationMm, suprasternaleStationMm, windowMm, anchors } = params;
  const run: number = suprasternaleStationMm - hipStationMm;
  if (!(run > 0 && Number.isFinite(run)))
    throw new Error("trunk length suprasternaleStationMm must exceed hipStationMm");
  if (!(windowMm > 0 && Number.isFinite(windowMm)))
    throw new Error("trunk length windowMm must be positive");

  const corners: number[] = [hipStationMm];
  const changes: number[] = [];
  let before: number = 0;
  let value: number = 0;
  function add(next: number, move: number): void {
    const span: number = next - corners[corners.length - 1]!;
    if (!(span > 0 && Number.isFinite(span)))
      throw new Error("trunk length anchor corners must be strictly increasing");
    const after: number = (move - value) / span;
    if (!Number.isFinite(after - before))
      throw new RangeError("Invalid trunk length anchor slope.");
    corners.push(next);
    changes.push(after - before);
    value = move;
    before = after;
  }
  for (const anchor of anchors)
    add(hipStationMm + anchor.share * run, anchor.slope);
  add(suprasternaleStationMm, 1);
  changes.push(-before);

  return (stationMm: number): [number, number, number] => {
    if (stationMm <= hipStationMm - windowMm) return [0, 0, 0];
    if (stationMm >= suprasternaleStationMm + windowMm) return [1, 0, 0];
    const out: [number, number, number] = [0, 0, 0];
    for (let i: number = 0; i < corners.length; ++i) {
      if (stationMm <= corners[i]! - windowMm) break;
      const r: [number, number, number] = humanPathRunsRounded(
        stationMm,
        corners[i]!,
        windowMm,
      );
      out[0] += changes[i]! * r[0];
      out[1] += changes[i]! * r[1];
      out[2] += changes[i]! * r[2];
    }
    return out;
  };
}
