import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { readHumanDigitBones } from "../../../hand-kinematics/readHumanDigitBones";
import type { Surface as MeasureHumanHandVoiceSurface } from "./Surface";
import { TIPS as MEASURE_HUMAN_HAND_VOICE_TIPS } from "./TIPS";
import { digitName as measureHumanHandVoiceDigitName } from "./digitName";

/** List the fingertips a hand can reach on this body. */
export function instrumentDigits(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): MeasureHumanHandVoiceSurface[] {
  return MEASURE_HUMAN_HAND_VOICE_TIPS.filter(
    (tip: MeasureHumanHandVoiceSurface): boolean =>
      readHumanDigitBones(side, measureHumanHandVoiceDigitName(tip)).every(
        (bone: AutoMovieHumanoidBone): boolean =>
          context.body.topology.reachableBones.includes(bone),
      ),
  );
}
