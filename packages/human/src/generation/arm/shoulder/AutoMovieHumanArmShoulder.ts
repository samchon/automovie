import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyCalibration,
} from "@automovie/interface";

import { humanArmShoulderGlenohumeral } from "../../../internal/arm/arm-shoulder/humanArmShoulderGlenohumeral";

/**
 * The glenohumeral centre from the shoulders the trunk builds, by the same
 * rule for every person: `AutoMovieHumanArmBones.ACROMION` of acromion-radiale
 * straight under the shoulder point (de Leva 1996 Table 2; ISO 8559-1 3.1.1
 * puts the shoulder point on the skin straight above the acromion's lateral
 * edge), and across the body the arm root's girth radius inside the shoulder
 * section's lateral extremity at that height, fore and aft among the points
 * that near the extremity.
 *
 * It reads no arm and no elbow, so the bones can be placed from it. The trunk
 * will publish this centre from its own inputs; until then the arm and the
 * skeleton both take it from here.
 */
export namespace AutoMovieHumanArmShoulder {
  /**
   * The glenohumeral centre of a side, world millimetres.
   *
   * @param calibration Calibration holding the `upper` chain and its event.
   * @param side Side.
   * @param acromionRadiale Acromion-radiale length, mm.
   */
  export function glenohumeral(
    calibration: IAutoMovieHumanBodyCalibration,
    side: "left" | "right",
    acromionRadiale: number,
  ): AutoMovieVector3Tuple {
    return humanArmShoulderGlenohumeral(calibration, side, acromionRadiale);
  }
}
