import { IAutoMovieKeyframe, IAutoMoviePose } from "@automovie/interface";

/**
 * Prepare the keys of one easing: each key eases out of itself.
 */
export function prepareKey(
  easing: IAutoMovieKeyframe["easing"],
): (time: number, pose: IAutoMoviePose) => IAutoMovieKeyframe {
  return (time: number, pose: IAutoMoviePose): IAutoMovieKeyframe => ({
    time,
    pose,
    expression: null,
    easing,
    bezier: null,
  });
}
