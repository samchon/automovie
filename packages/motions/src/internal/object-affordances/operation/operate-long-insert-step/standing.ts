import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { posture as humanSupportCarryPosture } from "../../../carrier-support/human-support-carry/posture";
import { stance as operateLongInsertStepStance } from "./stance";

/**
 * The entry's posture carried to a stance, standing on the legs a step's walk
 * ended on: its root, its leg goals and the hips' and toes' joints, since a
 * walk ends on its own gait's stance; the arms and the trunk stay the
 * entry's, carried.
 * Parameter posture: The entry's posture.
 * Parameter toward: The unit horizontal line.
 * Parameter x: Metres along it.
 * Parameter ended: The posture the last walk ended on; the carried entry alone
 * when absent.
 * Returns: The standing posture.
 */
export function standing(
  posture: IAutoMovieMotionHumanPosture,
  toward: IAutoMovieVector3,
  x: number,
  ended?: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  const carried: IAutoMovieMotionHumanPosture = humanSupportCarryPosture(
    operateLongInsertStepStance(toward, x),
    posture,
  );
  if (ended === undefined) return carried;
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...carried.limbs };
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...carried.joints,
  };
  if (ended.limbs.leftLeg !== undefined) limbs.leftLeg = ended.limbs.leftLeg;
  if (ended.joints.leftToes !== undefined)
    joints.leftToes = ended.joints.leftToes;
  if (ended.limbs.rightLeg !== undefined) limbs.rightLeg = ended.limbs.rightLeg;
  if (ended.joints.rightToes !== undefined)
    joints.rightToes = ended.joints.rightToes;
  if (ended.joints.hips !== undefined) joints.hips = ended.joints.hips;
  return { ...carried, root: ended.root, limbs, joints };
}
