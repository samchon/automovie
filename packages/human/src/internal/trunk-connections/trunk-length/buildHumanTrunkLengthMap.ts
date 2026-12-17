import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanPathRunsIdentity } from "../../kinematics/path-runs/humanPathRunsIdentity";
import type { IHumanTrunkLengthDeltas } from "./IHumanTrunkLengthDeltas";
import type { IHumanTrunkLengthParams } from "./IHumanTrunkLengthParams";
import { evaluateHumanHeadMove } from "./evaluateHumanHeadMove";
import { evaluateHumanNeckMove } from "./evaluateHumanNeckMove";
import { prepareHumanTrunkMove } from "./prepareHumanTrunkMove";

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
  const { shift, trunk, neck, head }: IHumanTrunkLengthDeltas = deltas;
  if (shift === 0 && trunk === 0 && neck === 0 && head === 0)
    return humanPathRunsIdentity;
  if (![shift, trunk, neck, head].every(Number.isFinite))
    throw new RangeError("Trunk length changes must be finite.");

  const move: ReturnType<typeof prepareHumanTrunkMove> =
    prepareHumanTrunkMove(params);
  const reference: IHumanTrunkLengthParams = {
    ...params,
    neckTop: { ...params.neckTop },
  };
  evaluateHumanNeckMove(reference.suprasternaleStationMm, reference);
  evaluateHumanHeadMove(reference.vaultStationMm, reference);
  // Past the final rounded corner the only surviving slope is
  // 1 + head / vaultRun. A flat or reversed tail has no global inverse.
  const vaultRun: number = reference.endStationMm - reference.vaultStationMm;
  if (
    !Number.isFinite(vaultRun) ||
    !Number.isFinite(reference.neckTop.side) ||
    !(1 + head / vaultRun > 0)
  )
    throw new RangeError("Invalid axial extent or non-rising cranial vault.");

  function jet(s: number): [number, number, number] {
    const t: [number, number, number] = move(s);
    const n: [number, number, number] = evaluateHumanNeckMove(s, reference);
    const h: [number, number, number] = evaluateHumanHeadMove(s, reference);
    return [
      s + shift + trunk * t[0] + neck * n[0] + head * h[0],
      1 + trunk * t[1] + neck * n[1] + head * h[1],
      trunk * t[2] + neck * n[2] + head * h[2],
    ];
  }
  return Object.assign((s: number): number => jet(s)[0], { jet });
}
