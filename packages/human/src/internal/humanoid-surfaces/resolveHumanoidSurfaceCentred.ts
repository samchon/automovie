import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";

export function resolveHumanoidSurfaceCentred(
  frame: IAutoMovieHumanSurfaces.IFrame,
): IAutoMovieHumanSurfaces.IFrame {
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
    ...(frame.forward === undefined ? {} : { forward: plane(frame.forward) }),
  };
}
