import { humanPathRunsRounded } from "../../kinematics/path-runs/humanPathRunsRounded";
import type { IHumanTrunkLengthParams } from "./IHumanTrunkLengthParams";

/**
 * Evaluate the unit level neck-length ramp `N(s)` and its first two
 * derivatives at reference station `stationMm`: identically 0 at and below
 * `suprasternaleStationMm` (so neck stretch never disturbs the thorax or
 * armscye) and identically 1 at and above `neckTop.side` (so the head above
 * the ears moves rigidly), with C2 transitions of half-width `windowMm`
 * (`Derived`).
 */
export function evaluateHumanNeckMove(
  stationMm: number,
  params: Pick<
    IHumanTrunkLengthParams,
    "suprasternaleStationMm" | "windowMm" | "neckTop"
  >,
): [number, number, number] {
  if (params.windowMm <= 0)
    throw new Error("trunk length windowMm must be positive");
  const start: number = params.suprasternaleStationMm + params.windowMm;
  const end: number = params.neckTop.side - params.windowMm;
  const run: number = end - start;
  if (run <= 0)
    throw new Error(
      "trunk length neck ramp requires neckTop.side - suprasternaleStationMm > 2 * windowMm",
    );
  const a: [number, number, number] = humanPathRunsRounded(
    stationMm,
    start,
    params.windowMm,
  );
  const b: [number, number, number] = humanPathRunsRounded(
    stationMm,
    end,
    params.windowMm,
  );
  return [(a[0] - b[0]) / run, (a[1] - b[1]) / run, (a[2] - b[2]) / run];
}
