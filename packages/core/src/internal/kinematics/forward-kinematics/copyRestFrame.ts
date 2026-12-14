import type { IAutoMovieRestFrame } from "@automovie/interface";

import { axisFrame } from "./axisFrame";

/** Copy only the affine maps present on the source frame. */
export function copyRestFrame(input: IAutoMovieRestFrame): IAutoMovieRestFrame {
  return {
    ...(input.flexion === undefined
      ? {}
      : { flexion: axisFrame(input.flexion) }),
    ...(input.abduction === undefined
      ? {}
      : { abduction: axisFrame(input.abduction) }),
    ...(input.twist === undefined ? {} : { twist: axisFrame(input.twist) }),
  };
}
