import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootPitch } from "./humanFootPitch";

/**
 * Where the ankle goes, and how far the toes extend, when a planted foot
 * reaches a rotation other than the one asked for: the foot turns about its
 * contact, which stays where the goal put it, and the toes take back the
 * pitch the foot lost, so they stay on the floor. When the shank leans past
 * the ankle's dorsal range, this is the heel-off of the terminal stance
 * rocker (Perry and Burnfield): the heel rises about the ball and the toes
 * dorsiflex at the metatarsophalangeal joints.
 * Parameter contact: The contact in the foot's rest frame, relative to the ankle.
 * Returns: The reader of the ankle point and the toes' added flexion, degrees,
 * positive lifting them, from the rotation the goal asked for, the rotation
 * the limb reached and the contact's world point under the asked rotation.
 */
export function prepareHumanFootHeelOff(
  contact: IAutoMovieVector3,
): (
  asked: IAutoMovieQuaternion,
  reached: IAutoMovieQuaternion,
  anchor: IAutoMovieVector3,
) => IAutoMovieMotionHumanFoot.IHeelOffResult {
  return (
    asked: IAutoMovieQuaternion,
    reached: IAutoMovieQuaternion,
    anchor: IAutoMovieVector3,
  ): IAutoMovieMotionHumanFoot.IHeelOffResult => ({
    ankle: AutoMovieEngineVector3.subtract(
      anchor,
      AutoMovieEngineQuaternion.rotateVector(reached, contact),
    ),
    toes: Math.max(0, humanFootPitch(asked) - humanFootPitch(reached)),
  });
}
