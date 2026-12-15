import type { IAutoMovieSolidJoin } from "@automovie/interface";

import { solidJoinClampCreate } from "../../internal/solid-join/solidJoinClampCreate";

/**
 * A join whose chords give way where they do not fit: the curve is traced once,
 * and while the join is refused at named places both chords shrink there by one
 * factor round the loop, spread by a raised cosine so it stays smooth. A rail
 * that leans along its part's station lines leans by the same factor less, as a
 * narrow rail needs no lean and a swinging one crosses itself. It is the clamped
 * overlap of a bevel, along the curve instead of per edge.
 */
export namespace AutoMovieCoreSolidJoinClamp {
  /**
   * Compose the join at the widest chords that stand.
   *
   * @param input The join's input; its widths are the widest.
   * @param compose Composes a join at given widths, with the places it fails.
   * @returns The join, or the last refusal where it names no place, a factor
   *   falls under `LEAST`, or `STEPS` shrinkings do not settle it.
   */
  export function create(
    input: IAutoMovieSolidJoin.IInput,
    compose: (input: IAutoMovieSolidJoin.IInput) => IAutoMovieSolidJoin.IResult,
  ): IAutoMovieSolidJoin.IResult {
    return solidJoinClampCreate(input, compose);
  }
}
