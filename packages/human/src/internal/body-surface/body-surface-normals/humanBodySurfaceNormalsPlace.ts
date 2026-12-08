import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodySurfaceNormals,
  IAutoMovieLoftChain,
} from "@automovie/interface";

/** World point of a phase on a sampled station. */
export function humanBodySurfaceNormalsPlace(
  target: IAutoMovieLoftChain,
  sample: IAutoMovieHumanBodySurfaceNormals.IStationSample,
  t: number,
): AutoMovieVector3Tuple {
  void target;
  return sample.at(t);
}
