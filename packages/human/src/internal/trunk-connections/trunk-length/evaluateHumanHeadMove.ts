import { humanPathRunsRounded } from "../../kinematics/path-runs/humanPathRunsRounded";
import type { IHumanTrunkLengthParams } from "./IHumanTrunkLengthParams";

/**
 * Evaluate the unit cranial-vault height ramp `H(s)` and its first two
 * derivatives at reference station `stationMm`: identically 0 below
 * `vaultStationMm - windowMm` (keeping the face, eyes, ears, and nose rigid)
 * and rising linearly to 1 at `endStationMm` (`Derived`).
 */
export function evaluateHumanHeadMove(
  stationMm: number,
  params: Pick<
    IHumanTrunkLengthParams,
    "vaultStationMm" | "endStationMm" | "windowMm"
  >,
): [number, number, number] {
  if (params.windowMm <= 0)
    throw new Error("trunk length windowMm must be positive");
  const run: number = params.endStationMm - params.vaultStationMm;
  if (run <= 0)
    throw new Error("trunk length endStationMm must exceed vaultStationMm");
  const r: [number, number, number] = humanPathRunsRounded(
    stationMm,
    params.vaultStationMm,
    params.windowMm,
  );
  return [r[0] / run, r[1] / run, r[2] / run];
}
