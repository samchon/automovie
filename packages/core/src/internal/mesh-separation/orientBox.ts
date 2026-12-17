import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add } from "../vectors/vector3/add";
import type { IOrientedBox } from "./IOrientedBox";

/**
 * A box of a frame in the frame's parent.
 *
 * @param bounds The box in the frame, metres.
 * @param position The frame's origin.
 * @param rotation The frame's turn.
 */
export function orientBox(
  { min, max }: { min: IAutoMovieVector3; max: IAutoMovieVector3 },
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IOrientedBox {
  return {
    center: add(
      position,
      rotateVector(rotation, {
        x: (min.x + max.x) / 2,
        y: (min.y + max.y) / 2,
        z: (min.z + max.z) / 2,
      }),
    ),
    half: {
      x: (max.x - min.x) / 2,
      y: (max.y - min.y) / 2,
      z: (max.z - min.z) / 2,
    },
    axes: [
      rotateVector(rotation, { x: 1, y: 0, z: 0 }),
      rotateVector(rotation, { x: 0, y: 1, z: 0 }),
      rotateVector(rotation, { x: 0, y: 0, z: 1 }),
    ],
  };
}
