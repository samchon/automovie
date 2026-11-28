/**
 * An authored impulse the solver applied to a scene body's articulation.
 *
 * The solver applies an impulse at the first substep of its cached interval, so
 * `seconds` is that interval's start, in local film seconds on the cache's
 * fixed-step lattice. The velocity a cached frame records at that instant is
 * the one before the blow, so readers interpolate the interval after it without
 * that velocity.
 */
export interface IAutoMoviePhysicalImpulseEvent {
  /** The scene body whose articulation took the impulse. */
  body: string;

  /** Local film seconds of the cached interval's start the impulse acted at. */
  seconds: number;
}
