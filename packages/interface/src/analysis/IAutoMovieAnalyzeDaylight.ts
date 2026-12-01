import type { IAutoMovieDaylightRequest } from "./IAutoMovieDaylightRequest";

/** Data and callback contracts shared by the AnalyzeDaylight operations. */
export namespace IAutoMovieAnalyzeDaylight {
  /**
   * Measure one workplane under one declared instant, one set of shades and one
   * set of luminaires.
   *
   * - Beam illuminance `DNI * max(0, dot(n, s))`, zeroed when a solid stops the
   * ray to the sun. - Sky illuminance `DHI * V`, where `V` is the unobstructed,
   * above-reference-ground fraction of a cosine-weighted hemisphere. An
   * unobstructed up-facing plane has `V = 1`; tilted or shaded planes keep
   * sampling error. - Each luminaire adds `I * max(0, dot(n, d)) / r^2`, zeroed
   * behind a solid. - Ground-reflected light is not modelled; that metric is
   * `unsupported`.
   *
   * Unanswerable quantities are reported, not approximated: an unimplemented
   * sky model gives an `unsupported` run, neither a sun nor a fitting gives
   * `not-run`, and a contrast ratio over a plane with a dark point is a gap.
   * Settings text preserves list order; ignored fields, signed zero and hash
   * collisions limit identity claims.
   *
   * The cosine-weighted sky estimate is exact only for an unobstructed plane
   * whose hemisphere lies wholly above the reference ground; otherwise the sky
   * term depends on `diffuseSamples`.
   */
  export interface IProps {
    /** Study to measure; validated in full before any ray is cast. */
    request: IAutoMovieDaylightRequest;
  }
}
