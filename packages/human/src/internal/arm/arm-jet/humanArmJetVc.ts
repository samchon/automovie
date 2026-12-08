import type {
  AutoMovieVector3Jet2,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { humanArmJetC } from "./humanArmJetC";

/** A constant vector. */
export function humanArmJetVc(v: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Jet2 {
  return [humanArmJetC(v[0]), humanArmJetC(v[1]), humanArmJetC(v[2])];
}
