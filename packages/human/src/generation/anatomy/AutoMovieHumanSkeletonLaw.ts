import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanSkeletonLaw,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanSkeletonLawBody } from "../../internal/kinematics/skeleton-law/humanSkeletonLawBody";
import { humanSkeletonLawComplete } from "../../internal/kinematics/skeleton-law/humanSkeletonLawComplete";
import { humanSkeletonLawDefine } from "../../internal/kinematics/skeleton-law/humanSkeletonLawDefine";
import { humanSkeletonLawDerive } from "../../internal/kinematics/skeleton-law/humanSkeletonLawDerive";

/**
 * The bind skeleton, placed by rule before any limb is lofted, in calibration
 * millimetres (forward +X, up +Y, left +Z, floor at y = 0).
 *
 * The head lane publishes its own joint and eye references. The trunk's
 * defining landmarks place the spine, shoulders and sagittal hip datum. Limb
 * bones then come from public dimensions and their own pure laws:
 *
 * - Arm: ArmBones.place converts the public landmark lengths into joint centres
 *   on the shared bind directions, starting at the glenohumeral centre.
 * - Hand: HandBones places metacarpals and phalanges from hand dimensions and
 *   explicit measured ratios or conventions, without a meshed palm solve.
 * - Leg: `AutoMovieHumanLegBones`: the hip by Hara's lateral place under the
 *   body's defining sagittal axis, the knee on the hip-to-ankle line, and the
 *   ankle at the lateral malleolus under the stance.
 * - Foot and toes: the foot's own centres (`AutoMovieHumanFootBones.of`), the
 *   ankle at the person's lateral malleolus height, moved under the stance.
 *
 * The limbs' skins then read their joints from here, so the skeleton comes
 * before the skin. Rules marked as conventions in `docs/anatomy/joint-range.md`
 * have no measured source.
 */
export namespace AutoMovieHumanSkeletonLaw {
  /**
   * Preserve the existing bones-only reader while production consumes the
   * complete anatomical definition.
   */
  export function derive(
    root: IAutoMovieHumanBodyCalibration,
    inputs: IAutoMovieHumanSkeletonLaw.IInputs,
  ): IAutoMovieResult<IAutoMovieHumanCalibrationBone[], IAutoMovieGeometryError, null> {
    return humanSkeletonLawDerive(root, inputs);
  }

  /**
   * Place every bone and retain the actual hand sources that own its joints.
   *
   * @param root Stature and the diagnostic sink; no source chain, event or pole
   *   is read.
   * @param inputs The limbs' inputs in calibration millimetres.
   * @returns Bones in parent-before-child order and their identical sided hand
   *   definitions.
   */
  export function define(
    root: IAutoMovieHumanBodyCalibration,
    inputs: IAutoMovieHumanSkeletonLaw.IInputs,
  ): IAutoMovieResult<IAutoMovieHumanSkeletonLaw.IOutput, IAutoMovieGeometryError, null> {
    return humanSkeletonLawDefine(root, inputs);
  }

  /**
   * Place only body-owned bones from public limb inputs and the common neck
   * datum.
   */
  export function body(
    root: Pick<IAutoMovieHumanBodyCalibration, "stature" | "diagnostics">,
    inputs: IAutoMovieHumanSkeletonLaw.IBodyInputs,
  ): IAutoMovieResult<IAutoMovieHumanSkeletonLaw.IOutput, IAutoMovieGeometryError, null> {
    return humanSkeletonLawBody(root, inputs);
  }

  /**
   * Add only actual head-owned bones to an existing body definition. The body's
   * bone objects and both hand/material records retain identity. Head bones
   * follow chest before its existing limb children, preserving the original
   * parent-before-child ordering and bind frame arithmetic.
   */
  export function complete(
    body: IAutoMovieHumanSkeletonLaw.IOutput,
    head: IAutoMovieHumanSkeletonLaw.IInputs["head"],
    S: number,
  ): IAutoMovieHumanSkeletonLaw.IOutput {
    return humanSkeletonLawComplete(body, head, S);
  }
}
