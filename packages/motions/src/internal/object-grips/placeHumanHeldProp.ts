import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { composeHumanGripRotation } from "./composeHumanGripRotation";

/** Compose the grip-local offset on the displayed world hand. */
export function placeHumanHeldProp(
  hand: IAutoMovieRigidTransform,
  offset: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return {
    position: AutoMovieCoreVector3.add(
      hand.position,
      AutoMovieCoreQuaternion.rotateVector(hand.rotation, offset.position),
    ),
    rotation: composeHumanGripRotation(hand.rotation, offset.rotation),
  };
}
