import type {
  AutoMovieVector3Jet2,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/** The first derivatives of a vector jet. */
export function humanArmJetFirst(a: AutoMovieVector3Jet2): AutoMovieVector3Tuple {
  return [a[0][1], a[1][1], a[2][1]];
}
