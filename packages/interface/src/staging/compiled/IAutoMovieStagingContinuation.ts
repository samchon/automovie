import type { IAutoMovieStagedMotion } from "./IAutoMovieStagedMotion";

/** A compiled motion at whose state another staging begins. */
export interface IAutoMovieStagingContinuation {
  /** The motion that went before. It is only read. */
  readonly motion: IAutoMovieStagedMotion;

  /**
   * The second of that motion which is second 0 of the new staging. The state is
   * the one just before it, so an impact at this very second has not happened.
   */
  readonly second: number;
}
