import type { IAutoMovieProductionCheck } from "./IAutoMovieProductionCheck";

/**
 * A scalar criterion evaluated by project code under explicit input-byte
 * tracking.
 *
 * A retained numeric receipt is checked again against the current criterion
 * and exact input bytes. If those inputs change during measurement, the run
 * reports stale without replacing its receipt.
 */
export interface IAutoMovieProductionCheckMeasurement
  extends IAutoMovieProductionCheck.IBase {
  /**
   * Routes to local measurement execution for an explicit run, or to the
   * matching retained receipt during a status read.
   */
  readonly kind: "measure";

  /**
   * Optional project-relative defining module used as the root of the loaded
   * source graph. The CLI uses the loaded check entry when omitted.
   */
  readonly source?: string;

  /**
   * Explicit project-relative files affecting the result. A nested production
   * can name shared files whose resolved destinations remain within its
   * owning checkout.
   *
   * Use the smallest complete set, including code or data omitted from the
   * loaded source graph. The runner checks the named path and its actual
   * filesystem destination.
   */
  readonly inputs: readonly string[];

  /** Nonblank unit shared by the observed number and all supplied limits. */
  readonly unit: string;

  /** Optional inclusive lower bound in the observation unit. */
  readonly minimum?: number;

  /** Optional inclusive upper bound in the observation unit. */
  readonly maximum?: number;

  /**
   * Synchronous or asynchronous callback receiving the production root and
   * returning the observed number. Keep the declared inputs unchanged during
   * execution.
   *
   * The callback is trusted production code and can use the project root. The
   * checker compares the returned measurement with the supplied bounds.
   */
  readonly measure: (root: string) => number | Promise<number>;
}
