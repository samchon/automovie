/**
 * Measured residual, constraint slack and solver counts at a refusal or
 * undecided stop. All fields are plain data so memos can retain them.
 */
export interface IAutoMovieSolverWitness {
  /** Film second where the limiting constraint was measured, when timed. */
  readonly filmSecond?: number;

  /** Named task, contact, site, joint or invariant that limited the solve. */
  readonly task: string;

  /** Measured position residual in metres, absent when non-positional. */
  readonly positionMetres?: number;

  /** Measured orientation residual in radians, absent when non-angular. */
  readonly orientationRadians?: number;

  /** Worst joint range excess in degrees, absent when not joint-limited. */
  readonly romExcessDegrees?: number;

  /** Signed support hull margin in metres (positive inside), when applicable. */
  readonly supportMarginMetres?: number;

  /** Measured limiting quantity in `unit`. */
  readonly measured?: number;

  /** Admitted limit in `unit`. */
  readonly bound?: number;

  /** Unit of `measured`, `bound` and `signedSlack` (e.g. "m", "rad", "deg", "s"). */
  readonly unit?: string;

  /** Signed slack in `unit` (positive inside the bound, negative outside). */
  readonly signedSlack?: number;

  /** Outer solver iterations completed before stopping. */
  readonly iterations?: number;

  /** Final trust-region gain ratio, or null when no trial step evaluated it. */
  readonly gainRatio?: number | null;
}
