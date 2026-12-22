import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** A field's 2-jet in its cross parameter `s` and the band's clock `v`. */
export interface IConstructionPortBandJet2 {
  p: AutoMovieVector3Tuple;
  s: AutoMovieVector3Tuple;
  v: AutoMovieVector3Tuple;
  ss: AutoMovieVector3Tuple;
  sv: AutoMovieVector3Tuple;
  vv: AutoMovieVector3Tuple;
}
