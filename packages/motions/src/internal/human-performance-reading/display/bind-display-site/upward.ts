import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

export function upward(rotation: IAutoMovieQuaternion): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
}
