import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLimbRest,
  IAutoMovieHumanTrunkInputs,
} from "@automovie/interface";

import { humanTrunkLandmarksGlenohumeral } from "../../trunk/trunk-landmarks/humanTrunkLandmarksGlenohumeral";
import { HUMAN_TRUNK_SHAPES_SHOULDER } from "../../trunk/trunk-shapes/HUMAN_TRUNK_SHAPES_SHOULDER";

/** Direct canonical-left acromion/GH definition; no trunk or arm curves are evaluated. */
export function humanShoulderDatumCreate(
  inputs: Pick<
    IAutoMovieHumanTrunkInputs,
    "acromion" | "biacromial" | "scale"
  >,
  stature: number,
  neckSupport: Readonly<AutoMovieVector3Tuple>,
  halfBreadth: number = inputs.biacromial / 2,
): IAutoMovieHumanLimbRest.IShoulder {
  const shoulder: [number, number, number] = [
    HUMAN_TRUNK_SHAPES_SHOULDER.middle * stature,
    inputs.acromion,
    halfBreadth,
  ];
  return {
    shoulder,
    glenohumeral: humanTrunkLandmarksGlenohumeral(
      shoulder,
      neckSupport,
      inputs.scale,
    ),
  };
}
