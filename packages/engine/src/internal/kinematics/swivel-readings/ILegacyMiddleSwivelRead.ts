import type { IAutoMovieSwivelArcs } from "@automovie/interface";

export interface ILegacyMiddleSwivelRead {
  /** An untagged reading has no discriminator. */
  readonly type?: never;

  /** The middle angle's sine as a sinusoid of the swivel. */
  sine: IAutoMovieSwivelArcs.ISinusoid;

  /** A middle reading has no outer vector. */
  readonly y?: never;

  /** A middle reading has no outer vector. */
  readonly x?: never;

  /** A middle reading has no outer sign. */
  readonly turn?: never;
}
