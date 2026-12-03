import type { AutoMovieVector3Tuple } from "@automovie/interface";

/*
 * A point of a band's loop with its first and second derivatives in the band's
 * clock.
 */
export type Loop = (clock: number) => Loop.IResult;

/** Named shapes of `Loop`. */
namespace Loop {
  export interface IResult {
    p: AutoMovieVector3Tuple;
    d1: AutoMovieVector3Tuple;
    d2: AutoMovieVector3Tuple;
  }
}
