import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanLimbRest,
} from "@automovie/interface";

import { HUMAN_TRUNK_SHAPES_SHOULDER } from "../../trunk/trunk-shapes/HUMAN_TRUNK_SHAPES_SHOULDER";
import { humanShoulderJointOf } from "../shoulder-joint/humanShoulderJointOf";

/**
 * The left shoulder point and the shoulder joint's centre under it.
 *
 * @param measures Resolved body measures, mm.
 * @param neck The neck's joint with the trunk, mm. The neck's side stands its
 * tape radius out from there and turns the joint's offset.
 */
export function humanShoulderDatumCreate(
  measures: IAutoMovieHumanBodyMeasures,
  neck: AutoMovieVector3Tuple,
): IAutoMovieHumanLimbRest.IShoulder {
  const shoulder: AutoMovieVector3Tuple = [
    HUMAN_TRUNK_SHAPES_SHOULDER.middle * measures.stature,
    measures.acromialHeight,
    measures.biacromialBreadth / 2,
  ];
  return {
    shoulder,
    glenohumeral: humanShoulderJointOf(
      shoulder,
      [neck[0], neck[1], measures.neckCircumference / (2 * Math.PI)],
      1,
    ).centre,
  };
}
