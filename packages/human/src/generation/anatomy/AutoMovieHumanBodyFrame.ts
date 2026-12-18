import type {
  IAutoMovieHumanBodyFrame,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import { humanBodyFrameCreate } from "../../internal/kinematics/body-frame/humanBodyFrameCreate";

/**
 * Shared ankle-relative anatomical placement, before local curves or constraints.
 * C7 denotes posterior skin, not the vertebral joint. The perineal estimate
 * denotes the lowest skin chord's midpoint. Both are read on MakeHuman's average
 * bodies, not supplied skeletal measurements. The origin is the midpoint of the
 * ankle joints, so the ankles stand at X=0.
 * The perineum is S00's lower pole and the sagittal origin of the limb rest law;
 * it is not reconstructed from a completed soft-tissue trunk.
 */
export namespace AutoMovieHumanBodyFrame {
  /** Apply the per-stature places in world mm, then the publication scale. */
  export function create(
    measures: IAutoMovieHumanBodyMeasures,
    scale: number,
  ): IAutoMovieHumanBodyFrame.IOutput {
    return humanBodyFrameCreate(measures, scale);
  }
}
