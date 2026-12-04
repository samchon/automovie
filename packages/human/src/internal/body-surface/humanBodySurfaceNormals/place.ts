import type { AutoMovieVector3Tuple, IAutoMovieHumanBodySurfaceNormals, IAutoMovieLoftChain } from "@automovie/interface";

export function place(
  target: IAutoMovieLoftChain,
  sample: IAutoMovieHumanBodySurfaceNormals.IStationSample,
  t: number,
): AutoMovieVector3Tuple {
  void target;
  return sample.at(t);
}
