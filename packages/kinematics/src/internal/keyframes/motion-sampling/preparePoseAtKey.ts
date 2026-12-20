import {
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePose,
} from "@automovie/interface";

export function preparePoseAtKey(
  motion: IAutoMovieMotion,
): (key: IAutoMovieKeyframe) => IAutoMoviePose {
  const skeleton: string = motion.skeleton;
  return (key: IAutoMovieKeyframe): IAutoMoviePose => ({
    ...key.pose,
    skeleton,
  });
}
