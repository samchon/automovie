import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { STAND_ELBOW } from "../locomotion/STAND_ELBOW";
import { standAbduction } from "../locomotion/standAbduction";

export namespace jumpJoints {
  /*
   * The shoulders' flexion at take-off, degrees: the arm swing that adds to
   * take-off velocity (Ashby and Heegaard 2002, J. Biomech. 35).
   */
  export const JUMP_JOINTS_TAKEOFF: number = 60;

  /*
   * The shoulders' flexion at touchdown, degrees, lowering to the stand through
   * the landing (provisional).
   */
  export const JUMP_JOINTS_LANDING: number = 30;

  /*
   * Degrees of shoulder flexion per degree of elbow flexion the swinging arm
   * adds to the relaxed elbow (provisional).
   */
  export const JUMP_JOINTS_SHOULDER_PER_ELBOW: number = 3;

  /*
   * The jump's relaxed hands, upright trunk and arm swing at their authored
   * flexions. Push, flight and their endpoint readers use this same table.
   * Parameter body: The actual body whose resting fingers and arm separation are
   * read.
   * Parameter upright: The jump's upright clinical joints.
   * Returns: The joint table's reader, at the left and right shoulder flexions,
   * degrees. Each read returns a fresh record and fresh arm tuples.
   */
  export function prepareJumpJoints(
    body: IAutoMovieMotionHumanBody,
    upright: IAutoMovieMotionHumanPosture["joints"],
  ): (left: number, right: number) => IAutoMovieMotionHumanPosture["joints"] {
    const abduction: number = standAbduction(body);
    const prefix: IAutoMovieMotionHumanPosture["joints"] = {
      ...body.relaxed,
      ...upright,
    };
    return (
      left: number,
      right: number,
    ): IAutoMovieMotionHumanPosture["joints"] => ({
      ...prefix,
      leftUpperArm: [left, abduction, 0],
      rightUpperArm: [right, abduction, 0],
      leftLowerArm: [STAND_ELBOW + left / JUMP_JOINTS_SHOULDER_PER_ELBOW, 0, 0],
      rightLowerArm: [
        STAND_ELBOW + right / JUMP_JOINTS_SHOULDER_PER_ELBOW,
        0,
        0,
      ],
    });
  }
}
