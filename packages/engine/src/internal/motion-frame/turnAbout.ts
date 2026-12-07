import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

export function turnAbout(
  frame: IAutoMovieRigidTransform,
  from: IAutoMovieVector3,
  turn: IAutoMovieQuaternion,
): IAutoMovieRigidTransform {
  return {
    position: AutoMovieEngineVector3.add(
      from,
      AutoMovieEngineQuaternion.rotateVector(
        turn,
        AutoMovieEngineVector3.subtract(frame.position, from),
      ),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(turn, frame.rotation),
  };
}
