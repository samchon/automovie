import type {
  AutoMovieVector3Jet2,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { humanJetC } from "./humanJetC";

/** A constant vector. */
export function humanJetVc(
  v: Readonly<AutoMovieVector3Tuple>,
): AutoMovieVector3Jet2 {
  return [humanJetC(v[0]), humanJetC(v[1]), humanJetC(v[2])];
}
