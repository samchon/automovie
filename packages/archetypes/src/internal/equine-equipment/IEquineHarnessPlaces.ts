import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Where a harness lies on a horse, in the horse's frame, metres. Each place
 * off the median plane is the left one; the right one mirrors it.
 */
export interface IEquineHarnessPlaces {
  /** The point of draft, where a trace pulls the breast collar. */
  draft: IAutoMovieVector3;

  /** The bit ring at the mouth's side. */
  bit: IAutoMovieVector3;

  /** The neck strap's foot on the breast collar. */
  foot: IAutoMovieVector3;

  /** The neck strap's top over the crest. */
  crest: IAutoMovieVector3;

  /** The neck strap's ring, halfway up. */
  ring: IAutoMovieVector3;

  /** The driving saddle's terret. */
  terret: IAutoMovieVector3;

  /** Midway between the tugs, where a cart's shafts are held. */
  hitch: IAutoMovieVector3;

  /** The barrel's half-width at the tugs, its widest. */
  side: number;
}
