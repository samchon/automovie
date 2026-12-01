import type { IAutoMovieViewSectionField } from "./IAutoMovieViewSectionField";

/** An admitted ray's six radial components. */
export interface IAutoMovieViewSectionFieldReadSuccess {
  /** Discriminator of an admitted ray. */
  success: true;

  /** The ray's radial value with its derivatives. */
  value: IAutoMovieViewSectionField.IRadialJet;
}
