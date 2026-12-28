import type { IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import type { IHumanoidSurfaceFrame } from "./IHumanoidSurfaceFrame";

export function resolveHumanoidSurfaceMirrored(
  frame: IHumanoidSurfaceFrame,
): IHumanoidSurfaceFrame {
  function flip(v: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      // A direct ray gives positive zero on the plane, even if the other
      // carrier is missing and its reflected frame cannot be used.
      x: v.x === 0 ? 0 : -v.x,
      y: v.y,
      z: v.z,
    };
  }
  return {
    ...frame,
    bone: HUMAN_JOINT_TABLE.get(frame.bone)?.mirror ?? frame.bone,
    point: flip(frame.point),
    normal: flip(frame.normal),
  };
}
