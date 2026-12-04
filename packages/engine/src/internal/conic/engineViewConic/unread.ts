import type { IAutoMovieViewConic } from "@automovie/interface";

/*
 * The refusal of a total reader where {@link read} has no reading.
 */
export function unread(curve: IAutoMovieViewConic.ICurve, phi: number): Error {
  return new Error(
    curve.failure !== null
      ? `View conic failed (${curve.failure}) and has no radius at phase ${phi}`
      : `View conic has no admitted ray at phase ${phi}`,
  );
}
