import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { composeHumanGripRotation } from "./composeHumanGripRotation";

/** Compose the grip-local offset on the displayed world hand. */
export function placeHumanHeldProp(
  hand: IAutoMovieRigidTransform,
  offset: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return {
    position: AutoMovieEngineVector3.add(
      hand.position,
      AutoMovieEngineQuaternion.rotateVector(hand.rotation, offset.position),
    ),
    rotation: composeHumanGripRotation(hand.rotation, offset.rotation),
  };
}
