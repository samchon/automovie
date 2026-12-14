import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/AutoMovieCoreVector3";

export function turnAbout(
  frame: IAutoMovieRigidTransform,
  from: IAutoMovieVector3,
  turn: IAutoMovieQuaternion,
): IAutoMovieRigidTransform {
  return {
    position: AutoMovieCoreVector3.add(
      from,
      AutoMovieCoreQuaternion.rotateVector(
        turn,
        AutoMovieCoreVector3.subtract(frame.position, from),
      ),
    ),
    rotation: AutoMovieCoreQuaternion.multiply(turn, frame.rotation),
  };
}
