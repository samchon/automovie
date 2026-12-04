import type { AutoMovieVector3Tuple, IAutoMovieHumanHeadTapeStation, IAutoMovieLoftSectionFrame } from "@automovie/interface";

export function vector(
  frame: IAutoMovieLoftSectionFrame,
  local: IAutoMovieHumanHeadTapeStation.VectorLocal,
): AutoMovieVector3Tuple {
  return frame.u.map(
    (x: number, i: number): number => x * local[0] + frame.v[i]! * local[1],
  ) as AutoMovieVector3Tuple;
}
