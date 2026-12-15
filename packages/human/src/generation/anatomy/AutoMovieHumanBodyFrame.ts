import type {
  IAutoMovieHumanBodyFrame,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import { humanBodyFrameCreate } from "../../internal/kinematics/body-frame/humanBodyFrameCreate";
import { humanBodyFrameSkeletalAnkleForward } from "../../internal/kinematics/body-frame/humanBodyFrameSkeletalAnkleForward";

/**
 * Shared ankle-relative anatomical placement, before local curves or constraints.
 * C7 denotes posterior skin, not the vertebral joint. The perineal estimate
 * denotes the lowest skin chord's midpoint. Their two/three-person aggregate
 * AP priors are weak placement conventions, not supplied skeletal measurements.
 * The perineum is S00's lower pole and the sagittal origin of the limb rest law;
 * it is not reconstructed from a completed soft-tissue trunk.
 */
export namespace AutoMovieHumanBodyFrame {
  /**
   * Retained nominal ankle-joint AP placement in the same world frame.
   * The old ankle regression is not a measured loop-centroid-to-bone map.
   * Foot local ankle X=0 is translated to this value once; it does not
   * translate the frame's skin priors or force a generated loop centroid.
   */
  export function skeletalAnkleForward(
    fat: number,
    muscularity: number,
    scale: number,
  ): number {
    return humanBodyFrameSkeletalAnkleForward(fat, muscularity, scale);
  }

  /** Apply the original aggregate priors in world mm, then the publication scale. */
  export function create(
    measures: IAutoMovieHumanBodyMeasures,
    scale: number,
  ): IAutoMovieHumanBodyFrame.IOutput {
    return humanBodyFrameCreate(measures, scale);
  }
}
