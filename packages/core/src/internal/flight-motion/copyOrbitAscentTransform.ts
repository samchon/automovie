import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

/** Give each sample its own transform objects. */
export function copyOrbitAscentTransform(
  transform: IAutoMovieMotionFrameSample["transform"],
): IAutoMovieMotionFrameSample["transform"] {
  return {
    position: { ...transform.position },
    rotation: { ...transform.rotation },
  };
}
