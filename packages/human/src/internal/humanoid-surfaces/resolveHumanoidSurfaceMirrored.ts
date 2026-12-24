import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanoidSurfaceFrame } from "./IHumanoidSurfaceFrame";

export function resolveHumanoidSurfaceMirrored(
  frame: IHumanoidSurfaceFrame,
): IHumanoidSurfaceFrame {
  function flip(v: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      x: -v.x,
      y: v.y,
      z: v.z,
    };
  }
  return {
    ...frame,
    bone: frame.bone.startsWith("left")
      ? `right${frame.bone.slice(4)}`
      : frame.bone.startsWith("right")
        ? `left${frame.bone.slice(5)}`
        : frame.bone,
    point: flip(frame.point),
    normal: flip(frame.normal),
  };
}
