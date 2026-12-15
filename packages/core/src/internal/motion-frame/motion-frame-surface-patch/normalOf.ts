import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../../math/algebra/AutoMovieCoreQuaternion";
import { UP } from "../../vectors/vector3/UP";

export function normalOf(frame: IAutoMovieRigidTransform): IAutoMovieVector3 {
  return AutoMovieCoreQuaternion.rotateVector(frame.rotation, UP);
}
