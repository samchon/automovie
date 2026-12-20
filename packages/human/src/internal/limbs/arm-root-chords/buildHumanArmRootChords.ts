import { AutoMovieGeometryConstructionPortField } from "@automovie/geometry";
import type { IHumanArmRootChordsParams } from "./IHumanArmRootChordsParams";
import type { IHumanArmRootChordsResult } from "./IHumanArmRootChordsResult";
import { humanArmRootPhaseWindow } from "./humanArmRootPhaseWindow";

const TURN: number = 2 * Math.PI;

/**
 * Build asymmetric arm-side and trunk-side G2 root-merge blend chords around
 * the proximal arm circumference from injectable periodic parameters.
 *
 * Mathematical and anatomical basis:
 * - Interpolates the periodic circumferential base chord profile `c_0(phi)`
 *   using `AutoMovieGeometryConstructionPortField.periodic` (`Derived` periodic
 *   harmonic/spline interpolation on `S^1`).
 * - Applies C2-windowed asymmetric modulation:
 *   `c_arm(phi) = c_0(phi) * (1 - alpha_fold * w_fold(phi)) * (1 - alpha_return * w_return(phi))`
 *   `c_trunk(phi) = c_0(phi) * (1 + beta_fold * w_fold(phi))`
 *   so the trunk spreads curvature smoothly over the anterior axillary fold
 *   while the arm return stays tight to the proximal humeral wall.
 *
 * Provisional limitation: parameter sets supplied for individual specimens are
 * `ESTIMATE` values calibrated against visual fold inspections; future
 * revisions should compute modulation windows directly from realized
 * pectoralis/latissimus axillary fold geometry and principal curvatures.
 */
export function buildHumanArmRootChords(
  params: IHumanArmRootChordsParams,
): IHumanArmRootChordsResult {
  if (
    !Number.isInteger(params.sampleCount) ||
    params.sampleCount < 4
  )
    throw new Error(
      "arm root chords require an integer sampleCount of at least 4",
    );
  if (params.baseChordsMm.length < 3)
    throw new Error("arm root chords require at least 3 periodic base chords");
  for (const chord of params.baseChordsMm) {
    if (chord <= 0)
      throw new Error("arm root base chords must be strictly positive");
  }
  if (params.armFoldAttenuation < 0 || params.armFoldAttenuation >= 1)
    throw new Error("armFoldAttenuation must lie in [0, 1)");
  if (params.armReturnAttenuation < 0 || params.armReturnAttenuation >= 1)
    throw new Error("armReturnAttenuation must lie in [0, 1)");
  if (params.trunkFoldExpansion < 0)
    throw new Error("trunkFoldExpansion must be non-negative");

  const commonWidth: ReturnType<
    typeof AutoMovieGeometryConstructionPortField.periodic
  > = AutoMovieGeometryConstructionPortField.periodic([...params.baseChordsMm]);

  const chords: number[] = [];
  const hostChords: number[] = [];
  for (let k: number = 0; k < params.sampleCount; ++k) {
    const phase: number = (TURN * k) / params.sampleCount;
    const fold: number = humanArmRootPhaseWindow(phase, params.foldWindow);
    const returnToArm: number = humanArmRootPhaseWindow(
      phase,
      params.returnWindow,
    );
    const [width]: readonly number[] = commonWidth.at(phase);
    chords.push(
      width! *
        (1 - params.armFoldAttenuation * fold) *
        (1 - params.armReturnAttenuation * returnToArm),
    );
    hostChords.push(width! * (1 + params.trunkFoldExpansion * fold));
  }
  return { chords, hostChords };
}
