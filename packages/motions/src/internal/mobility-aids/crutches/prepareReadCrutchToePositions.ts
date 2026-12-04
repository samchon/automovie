import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { HumanContactWindow } from "../../../law/internal/HumanContactWindow";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../posture/internal/prepareResolveHumanPosture";

/*
 * The solved toe joints' world positions for a crutch posture. Stairs and the
 * level walk share this forward-kinematics read; each law keeps its own tread
 * or floor bearing threshold.
 */
export function prepareReadCrutchToePositions(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => HumanContactWindow.Toes {
  const place = preparePoseBones(body, TOE_BONES);
  const resolve = prepareResolveHumanPosture(body);
  return (posture: IAutoMovieMotionHumanPosture): HumanContactWindow.Toes => {
    const placed: IAutoMovieResolvedBones = place(resolve(posture).pose);
    return {
      leftFoot: placed[AutoMovieEngineBoneIndex.leftToes]!.worldPosition,
      rightFoot: placed[AutoMovieEngineBoneIndex.rightToes]!.worldPosition,
    };
  };
}

const TOE_BONES: readonly AutoMovieHumanoidBone[] = ["leftToes", "rightToes"];
