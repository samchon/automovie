import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read a unit contact axis in world coordinates using the frame's rotation. */
export function readContactFrameAxisRigidContactFrames(
  frame: IAutoMovieTransform,
  axis: "x" | "y" | "z",
): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
    x: axis === "x" ? 1 : 0,
    y: axis === "y" ? 1 : 0,
    z: axis === "z" ? 1 : 0,
  });
}
