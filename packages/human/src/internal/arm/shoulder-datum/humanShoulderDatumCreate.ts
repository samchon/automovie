import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { IHumanLimbRest } from "../../kinematics/IHumanLimbRest";
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import { humanShoulderJointOf } from "../shoulder-joint/humanShoulderJointOf";
import { humanAcromionForward } from "./humanAcromionForward";

/**
 * The left shoulder point and the shoulder joint's centre under it.
 *
 * @param measures Resolved body measures, mm.
 *
 * ESTIMATE: the joint's offset was published for adults in millimetres. It grows with
 * stature over the mean one, which a child does not have.
 */
export function humanShoulderDatumCreate(measures: IAutoMovieHumanBodyMeasures): IHumanLimbRest.IShoulder {
  const shoulder: AutoMovieVector3Tuple = [
    humanAcromionForward(measures),
    measures.acromialHeight,
    measures.biacromialBreadth / 2,
  ];
  return {
    shoulder,
    glenohumeral: humanShoulderJointOf(shoulder, measures.stature / HUMAN_MEASURE_TABLE[measures.sex].stature[0]!),
  };
}
