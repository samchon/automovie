import type {
  IAutoMovieHumanHeadTape,
  IAutoMovieHumanHeadTapeBrow,
  IAutoMovieHumanHeadTapeSource,
} from "@automovie/interface";

import { humanHeadTapeBrowMaximum } from "../../../internal/head/head-tape-brow/humanHeadTapeBrowMaximum";

/**
 * Posterior tape search at one explicitly supplied anterior brow-seat datum.
 * The personal brow seat is a placement convention, not inferred from the
 * circumference target. The lower boundary belongs to the actual upper-head
 * source; an optimum on that construction boundary remains unresolved.
 *
 * Each candidate is one complete path measurement on the native source
 * (`AutoMovieHumanHeadTapeSource.measure`), the expensive unit of this search,
 * so the search is organised to request as few of them as its resolution
 * allows.
 */
export namespace AutoMovieHumanHeadTapeBrow {
  /**
   * Maximize the observed posterior path at a fixed original brow seat.
   *
   * A local maximum bracketed by two scan sites is refined by Brent's method
   * for a one-dimensional extremum without derivatives (R. P. Brent, Algorithms
   * for Minimization without Derivatives, 1973, ch. 5: golden-section steps
   * safeguarding successive parabolic interpolation). It replaces the former
   * pure golden-section refinement with the same termination: the retained
   * bracket is at most 1e-7 of the ownership span. Golden section shrinks the
   * bracket by 0.618 per measurement, about 33 measurements from a two-site
   * bracket; Brent's parabolic steps converge superlinearly near the smooth
   * maximum of the path length, and its golden safeguard keeps the worst case
   * near the golden-section count. Both locate the same local maximum to that
   * bracket; at the maximum the length is stationary, so the path length
   * differs between them by about half its second derivative times the squared
   * bracket, far below the closure's 1e-8 mm residual. Inadmissible planes
   * (below an ear attachment) read as minus infinity and force golden steps,
   * exactly as the comparisons of the former search did.
   */
  export function maximum(
    reader: IAutoMovieHumanHeadTapeSource.IReader,
    first: number,
    brow: number,
    attachments: readonly IAutoMovieHumanHeadTapeBrow.P2[],
    seed?: IAutoMovieHumanHeadTapeBrow.MaximumSeed,
    mode: IAutoMovieHumanHeadTapeBrow.Mode | undefined = undefined,
  ): IAutoMovieHumanHeadTape.IPath {
    return humanHeadTapeBrowMaximum(
      reader,
      first,
      brow,
      attachments,
      seed,
      mode,
    );
  }
}
