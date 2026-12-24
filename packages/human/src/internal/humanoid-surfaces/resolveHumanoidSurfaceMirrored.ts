import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";

export function resolveHumanoidSurfaceMirrored(
  frame: IAutoMovieHumanSurfaces.IFrame,
): IAutoMovieHumanSurfaces.IFrame {
  function flip(v: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      x: -v.x,
      y: v.y,
      z: v.z,
    };
  }
  return {
    ...frame,
    bone: (frame.bone.startsWith("left")
      ? `right${frame.bone.slice(4)}`
      : frame.bone.startsWith("right")
        ? `left${frame.bone.slice(5)}`
        : frame.bone) as AutoMovieHumanoidBone,
    point: flip(frame.point),
    normal: flip(frame.normal),
    ...(frame.forward === undefined ? {} : { forward: flip(frame.forward) }),
  };
}
