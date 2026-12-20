import type { IAutoMovieSwivelArcs } from "@automovie/interface";

export interface ILegacyOuterSwivelRead {
  /** An untagged reading has no discriminator. */
  readonly type?: never;

  /** The vector's `y` component as a sinusoid of the swivel. */
  y: IAutoMovieSwivelArcs.ISinusoid;

  /**
   * The vector's `x` component as a sinusoid of the swivel: the angle's
   * cosine times the middle angle's cosine.
   */
  x: IAutoMovieSwivelArcs.ISinusoid;

  /**
   * The sign the rest-relative angle takes: 1, or the clinical basis's
   * handedness for a twist.
   */
  turn: 1 | -1;

  /** An outer reading has no middle sine. */
  readonly sine?: never;
}
