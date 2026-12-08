import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { UP } from "../../vectors/vector3/UP";

export function normalOf(frame: IAutoMovieRigidTransform): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(frame.rotation, UP);
}
