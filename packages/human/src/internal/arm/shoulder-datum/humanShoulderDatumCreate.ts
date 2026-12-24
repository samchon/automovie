import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { IHumanLimbRest } from "../../kinematics/IHumanLimbRest";
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import { humanShoulderJointOf } from "../shoulder-joint/humanShoulderJointOf";
import { HUMAN_SHOULDER_DATUM_FORWARD } from "./HUMAN_SHOULDER_DATUM_FORWARD";

/**
 * The left shoulder point and the shoulder joint's centre under it.
 *
 * @param measures Resolved body measures, mm.
 * @param neck The neck's joint with the trunk, mm. The neck's side stands its
 * tape radius out from there and turns the joint's offset.
 *
 * ESTIMATE: the joint's offset was published for adults in millimetres. It grows with
 * the breadth of the shoulders over the mean one, which a child does not have.
 */
export function humanShoulderDatumCreate(
  measures: IAutoMovieHumanBodyMeasures,
  neck: AutoMovieVector3Tuple,
): IHumanLimbRest.IShoulder {
  const shoulder: AutoMovieVector3Tuple = [
    HUMAN_SHOULDER_DATUM_FORWARD * measures.stature,
    measures.acromialHeight,
    measures.biacromialBreadth / 2,
  ];
  return {
    shoulder,
    glenohumeral: humanShoulderJointOf(
      shoulder,
      [neck[0], neck[1], measures.neckCircumference / (2 * Math.PI)],
      measures.biacromialBreadth / HUMAN_MEASURE_TABLE[measures.sex].biacromialBreadth[0]!,
    ).centre,
  };
}
