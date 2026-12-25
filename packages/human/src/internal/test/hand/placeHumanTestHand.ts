import type { AutoMovieHumanSex, AutoMovieVector3Tuple } from "@automovie/interface";

import { humanArmPostureOf } from "../../arm/arm-law/humanArmPostureOf";
import type { IHumanHandMeasures } from "../../body-anatomy/IHumanHandMeasures";
import { HUMAN_POSTURE_A } from "../../body-anatomy/posture/HUMAN_POSTURE_A";
import type { IHumanHandBones } from "../../hand/IHumanHandBones";
import { humanHandBonesOf } from "../../hand/hand-bones/humanHandBonesOf";

/** A left hand at its wrist in the A-pose. */
export function placeHumanTestHand(
  wrist: AutoMovieVector3Tuple, given: IHumanHandMeasures, sex: AutoMovieHumanSex,
): IHumanHandBones.IOutput {
  return humanHandBonesOf(wrist, given, sex, humanArmPostureOf(HUMAN_POSTURE_A).hand, HUMAN_POSTURE_A);
}
