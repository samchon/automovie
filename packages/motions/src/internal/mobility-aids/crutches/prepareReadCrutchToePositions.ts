import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import type { Toes as HumanContactWindowToes } from "./human-contact-window/Toes";

/**
 * The solved toe joints' world positions for a crutch posture.
 *
 *   Stairs and the level walk share this forward-kinematics read; each law
 *   keeps its own tread or floor bearing threshold.
 *
 * @param body The body.
 * @returns The reader of both toe joints' world positions from a posture.
 */
export function prepareReadCrutchToePositions(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => HumanContactWindowToes {
  const place = preparePoseBones(body, TOE_BONES);
  const resolve = prepareResolveHumanPosture(body);
  return (posture: IAutoMovieMotionHumanPosture): HumanContactWindowToes => {
    const placed: IAutoMovieResolvedBones = place(resolve(posture).pose);
    return {
      leftFoot: placed[AutoMovieEngineBoneIndex.leftToes]!.worldPosition,
      rightFoot: placed[AutoMovieEngineBoneIndex.rightToes]!.worldPosition,
    };
  };
}

const TOE_BONES: readonly AutoMovieHumanoidBone[] = ["leftToes", "rightToes"];
