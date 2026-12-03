import type { IAutoMovieViewOutline } from "./IAutoMovieViewOutline";

/** A prepared outline. */
export interface IAutoMovieViewOutlineSuccess {
  /** Discriminator of a prepared outline. */
  success: true;
  /** The prepared outline. */
  value: IAutoMovieViewOutline.IOutline;
}
