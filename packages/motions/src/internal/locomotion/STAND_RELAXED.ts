import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { STAND_ELBOW } from "../jump/STAND_ELBOW";
import { STAND_RELAXED_ABDUCTION } from "./STAND_RELAXED_ABDUCTION";

/**
 * Relaxed hanging arms with no body, clinical degrees: 5 degrees of shoulder
 * abduction, 12 of elbow flexion and the hands at rest. Kept only for the
 * laws whose key tables do not yet take the body; each is moving to
 * `relaxed`, which hangs the arm clear of the body it belongs to, and this
 * goes with the last of them.
 */
export const STAND_RELAXED: Partial<
  Record<AutoMovieHumanoidBone, readonly [number, number, number]>
> = {
  ...HumanHandShape("left", "relaxed"),
  leftUpperArm: [0, STAND_RELAXED_ABDUCTION, 0],
  leftLowerArm: [STAND_ELBOW, 0, 0],
  ...HumanHandShape("right", "relaxed"),
  rightUpperArm: [0, STAND_RELAXED_ABDUCTION, 0],
  rightLowerArm: [STAND_ELBOW, 0, 0],
};
