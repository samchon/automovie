import type {
  AutoMovieVector3Jet2,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/** The second derivatives of a vector jet. */
export function humanArmJetSecond(a: AutoMovieVector3Jet2): AutoMovieVector3Tuple {
  return [a[0][2], a[1][2], a[2][2]];
}
