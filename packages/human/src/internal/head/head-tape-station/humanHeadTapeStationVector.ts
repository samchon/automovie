import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadTapeStation,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

/** Restore a native local vector without an origin translation. */
export function humanHeadTapeStationVector(
  frame: IAutoMovieLoftSectionFrame,
  local: IAutoMovieHumanHeadTapeStation.VectorLocal,
): AutoMovieVector3Tuple {
  return frame.u.map(
    (x: number, i: number): number => x * local[0] + frame.v[i]! * local[1],
  ) as AutoMovieVector3Tuple;
}
