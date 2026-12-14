import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieVector3,
} from "@automovie/interface";

export function resolveHumanoidSurfaceCentred(
  frame: IAutoMovieHumanoidSurfaces.IFrame,
): IAutoMovieHumanoidSurfaces.IFrame {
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
