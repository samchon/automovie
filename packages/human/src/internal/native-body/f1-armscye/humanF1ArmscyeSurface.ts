import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { AutoMovieHumanLandmarkSurface } from "../../../generation/body/measurement/AutoMovieHumanLandmarkSurface";
import { HUMAN_F1_ARMSCYE_PARAMS } from "../../../generation/f1/HUMAN_F1_ARMSCYE_PARAMS";
import type { IHumanArmscyeParams } from "../../trunk-connections/armscye/IHumanArmscyeParams";
import { createHumanArmscyeSurface } from "../../trunk-connections/armscye/createHumanArmscyeSurface";

/**
 * Build F1's dividing armscye surface by delegating to `createHumanArmscyeSurface`
 * with `HUMAN_F1_ARMSCYE_PARAMS.landmarksThoraxMm` as default.
 */
export function humanF1ArmscyeSurface(
  thorax: IAutoMovieHumanSegmentFrame,
  shoulder: Readonly<AutoMovieVector3Tuple>,
  elbow: Readonly<AutoMovieVector3Tuple>,
  params: Pick<IHumanArmscyeParams, "landmarksThoraxMm"> = HUMAN_F1_ARMSCYE_PARAMS,
): AutoMovieHumanLandmarkSurface.ISurface {
  return createHumanArmscyeSurface(
    thorax,
    shoulder,
    elbow,
    params.landmarksThoraxMm,
  );
}
