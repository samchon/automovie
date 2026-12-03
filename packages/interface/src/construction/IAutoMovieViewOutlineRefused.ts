import type { IAutoMovieViewOutline } from "./IAutoMovieViewOutline";

/** A source admission refusal. */
export interface IAutoMovieViewOutlineRefused
  extends IAutoMovieViewOutline.IFailure {
  /** Discriminator of a refusal. */
  success: false;
}
