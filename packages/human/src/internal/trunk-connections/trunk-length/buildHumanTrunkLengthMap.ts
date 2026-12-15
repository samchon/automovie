import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanPathRunsIdentity } from "../../kinematics/path-runs/humanPathRunsIdentity";
import type { IHumanTrunkLengthDeltas } from "./IHumanTrunkLengthDeltas";
import type { IHumanTrunkLengthParams } from "./IHumanTrunkLengthParams";
import { evaluateHumanHeadMove } from "./evaluateHumanHeadMove";
import { evaluateHumanNeckMove } from "./evaluateHumanNeckMove";
import { evaluateHumanTrunkMove } from "./evaluateHumanTrunkMove";

/**
 * Construct the C2 trunk-neck-head material station map
 * `M(s) = s + shift + trunk * T(s) + neck * N(s) + head * H(s)` with exact
 * analytical first and second derivatives (`Derived`).
 *
 * Returns the shared identity map when all four deltas are identically zero.
 */
export function buildHumanTrunkLengthMap(
  deltas: IHumanTrunkLengthDeltas,
  params: IHumanTrunkLengthParams,
): AutoMovieHumanPathRuns.IMap {
  if (
    deltas.shift === 0 &&
    deltas.trunk === 0 &&
    deltas.neck === 0 &&
    deltas.head === 0
  )
    return humanPathRunsIdentity;

  // Validate geometric domain bounds once at map construction.
  evaluateHumanTrunkMove(params.hipStationMm, params);
  evaluateHumanNeckMove(params.suprasternaleStationMm, params);
  evaluateHumanHeadMove(params.vaultStationMm, params);

  function jet(s: number): [number, number, number] {
    const t: [number, number, number] = evaluateHumanTrunkMove(s, params);
    const n: [number, number, number] = evaluateHumanNeckMove(s, params);
    const h: [number, number, number] = evaluateHumanHeadMove(s, params);
    return [
      s +
        deltas.shift +
        deltas.trunk * t[0] +
        deltas.neck * n[0] +
        deltas.head * h[0],
      1 + deltas.trunk * t[1] + deltas.neck * n[1] + deltas.head * h[1],
      deltas.trunk * t[2] + deltas.neck * n[2] + deltas.head * h[2],
    ];
  }
  return Object.assign((s: number): number => jet(s)[0], { jet });
}
