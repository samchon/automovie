import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { FLIP_X } from "./FLIP_X";

/**
 * A frame reflected in the plane through a mirror frame's origin square to its
 * +Y. The reflection H = I − 2nnᵀ is −(half turn about n) and negating X is
 * −(half turn about X), so H·R·diag(−1, 1, 1) is the proper rotation
 * q_n·q·q_x with q_n = (n, 0) and q_x = (1, 0, 0, 0).
 */
export function reflect(
  frame: IAutoMovieRigidTransform,
  origin: IAutoMovieVector3,
  halfTurn: IAutoMovieQuaternion,
): IAutoMovieRigidTransform {
  const depth: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(frame.position, origin),
    halfTurn,
  );
  return {
    position: AutoMovieEngineVector3.subtract(
      frame.position,
      AutoMovieEngineVector3.scale(halfTurn, 2 * depth),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(halfTurn, frame.rotation),
        FLIP_X,
      ),
    ),
  };
}
