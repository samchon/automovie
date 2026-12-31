/**
 * Inclusive final-output error bounds for spatial visual approximations across
 * geometry, kinematics, physics, film, render and compilation stages.
 *
 * Every bound governs the composed end result rather than per-step errors:
 * - Shortest orientation difference at most `0.5` degrees (`<= 0.5°`),
 *   including twist unless twist is unconstrained; equivalent orientations have
 *   zero error.
 * - Local-space positional displacement at most `0.005` (`0.5%`) of the
 *   relevant positive local reference extent, using a documented positive
 *   characteristic extent of the feature or its owner when the reference is
 *   zero and never world coordinates or distance from the world origin.
 * - Absolute size difference at most `0.005` (`0.5%`) of the reference
 *   magnitude, using a documented positive characteristic extent when the
 *   reference size is zero.
 *
 * Exact semantic invariants (topology, contacts, clearances, event timing,
 * discrete choices and explicit tighter caller constraints) remain exact and
 * are never relaxed by this policy. Unrelated units such as seconds or counts
 * carry no threshold here.
 */
export interface IAutoMovieVisualApproximationPolicy {
  /**
   * Inclusive maximum shortest orientation difference of the composed visual
   * output, in degrees (`0.5`).
   *
   * @minimum 0.5
   * @maximum 0.5
   */
  readonly maxRotationDegrees: 0.5;

  /**
   * Inclusive maximum local-space positional displacement as a dimensionless
   * fraction of the positive local reference extent (`0.005`, i.e. `0.5%`).
   * Never scaled by distance from the world origin; a zero reference uses a
   * documented positive characteristic extent of the feature or its owner.
   *
   * @minimum 0.005
   * @maximum 0.005
   */
  readonly maxRelativePosition: 0.005;

  /**
   * Inclusive maximum absolute size difference as a dimensionless fraction of
   * the reference magnitude (`0.005`, i.e. `0.5%`). A zero reference size uses
   * a documented positive characteristic extent of the feature or its owner.
   *
   * @minimum 0.005
   * @maximum 0.005
   */
  readonly maxRelativeSize: 0.005;
}
