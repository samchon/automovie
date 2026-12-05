import type { IAutoMovieMotionHumanBody } from "@automovie/interface";
import { HUMAN_TRUNK_POSE_CROUCH_ANKLE } from "../trunk-pose/HUMAN_TRUNK_POSE_CROUCH_ANKLE";

import { flexion } from "./flexion";

/**
 * The deepest drop of the hips the legs allow with the heels flat: from the
 * straight leg's height to the shank tilted by the crouching ankle's
 * dorsiflexion and the thigh tilted to the hip's flexion range.
 */
export function deepestDrop(body: IAutoMovieMotionHumanBody): number {
  const ankle: number = Math.min(
    HUMAN_TRUNK_POSE_CROUCH_ANKLE,
    flexion("leftFoot"),
  );
  const hip: number = flexion("leftUpperLeg");
  const radians: number = Math.PI / 180;
  return (
    body.measure.shank * (1 - Math.cos(ankle * radians)) +
    body.measure.thigh * (1 - Math.cos(hip * radians))
  );
}
