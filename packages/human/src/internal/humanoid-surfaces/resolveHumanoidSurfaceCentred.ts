import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanoidSurfaceFrame } from "./IHumanoidSurfaceFrame";

export function resolveHumanoidSurfaceCentred(
  frame: IHumanoidSurfaceFrame,
): IHumanoidSurfaceFrame {
  function plane(v: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      x: 0,
      y: v.y,
      z: v.z,
    };
  }
  return {
    ...frame,
    point: plane(frame.point),
    normal: plane(frame.normal),
  };
}
