import type { AutoMovieVector3Tuple } from "@automovie/interface";

/*
 * A point of a band's loop with its first and second derivatives in the band's
 * clock.
 */
export type Loop = (clock: number) => IConstructionLoopResult;

/** Named shapes of `Loop`. */
interface IConstructionLoopResult {
  p: AutoMovieVector3Tuple;
  d1: AutoMovieVector3Tuple;
  d2: AutoMovieVector3Tuple;
}
