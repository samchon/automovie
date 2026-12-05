/**
 * Owned scalar snapshots of one unresolved integration, without raw bones.
 */
export interface IFailureContext {
  /**
   * Requested world L, x/y/z, kg m²/s.
   */
  targetMomentum: [number, number, number];

  /**
   * Relative share and absolute kg m²/s, or null when physical control was
   * disabled.
   */
  momentumBudget: [number, number] | null;

  /**
   * The exact numeric absolute-plus-relative scale used by the metric, kg
   * m²/s.
   */
  momentumScale: number | null;

  /**
   * Principal moments at the unresolved interval's start, x/y/z, kg m².
   */
  startPrincipalMoments: [number, number, number] | null;

  /**
   * Principal-to-root quaternion x/y/z/w at that same start.
   */
  startPrincipalRotation: [number, number, number, number] | null;

  /**
   * Relative shape momentum at that start, x/y/z, kg m²/s.
   */
  startRelativeMomentum: [number, number, number] | null;

  /**
   * A secondary start-history problem, preserving the original failure.
   */
  startHistoryError: string | null;

  /**
   * Actual first-stage RHS quaternion x/y/z/w, before any knot normalization.
   */
  startOrientation: [number, number, number, number] | null;

  /**
   * Its body angular velocity x/y/z, rad/s.
   */
  startBodyRate: [number, number, number] | null;

  /**
   * Endpoint of the last rejected trial, seconds, or null before a rejection.
   */
  trialEndTime: number | null;

  /**
   * Principal moments at that endpoint, x/y/z, kg m².
   */
  endPrincipalMoments: [number, number, number] | null;

  /**
   * Principal-to-root quaternion x/y/z/w at that endpoint.
   */
  endPrincipalRotation: [number, number, number, number] | null;

  /**
   * Relative shape momentum at that endpoint, x/y/z, kg m²/s.
   */
  endRelativeMomentum: [number, number, number] | null;

  /**
   * A secondary endpoint-history problem, preserving the original failure.
   */
  endHistoryError: string | null;

  /**
   * Actual final-stage RHS quaternion x/y/z/w, before knot normalization.
   */
  endOrientation: [number, number, number, number] | null;

  /**
   * Its body angular velocity x/y/z, rad/s.
   */
  endBodyRate: [number, number, number] | null;

  /**
   * Actual failed physical probe time, seconds, or null without one.
   */
  failedProbeTime: number | null;

  /**
   * Principal moments at that probe, x/y/z, kg m², or null when unavailable.
   */
  principalMoments: [number, number, number] | null;

  /**
   * Principal-to-root quaternion x/y/z/w at the same probe, or null when
   * unavailable.
   */
  principalRotation: [number, number, number, number] | null;

  /**
   * Relative shape momentum in root axes, x/y/z, kg m²/s, or null when
   * unavailable.
   */
  relativeMomentum: [number, number, number] | null;

  /**
   * The failed dense root-to-world quaternion x/y/z/w, or null without a
   * physical probe.
   */
  denseOrientation: [number, number, number, number] | null;

  /**
   * The failed dense body angular velocity x/y/z, rad/s, or null without a
   * physical probe.
   */
  denseBodyRate: [number, number, number] | null;

  /**
   * A secondary failed-probe history problem, preserving the original
   * failure.
   */
  historyError: string | null;
}
