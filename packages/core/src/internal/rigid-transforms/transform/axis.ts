import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../../rotation/quaternion/rotateVector";

/** The unit direction of one of a frame's axes in its parent's space. */
export function axis(
  frame: Pick<IAutoMovieTransform, "rotation">,
  name: "x" | "y" | "z",
): IAutoMovieVector3 {
  return rotateVector(frame.rotation, { x: 0, y: 0, z: 0, [name]: 1 });
}
