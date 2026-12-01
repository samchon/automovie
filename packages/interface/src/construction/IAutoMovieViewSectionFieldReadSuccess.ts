import type { IAutoMovieViewSectionField } from "./IAutoMovieViewSectionField";

/** An admitted ray's six radial components. */
export interface IAutoMovieViewSectionFieldReadSuccess {
  success: true;
  value: IAutoMovieViewSectionField.IRadialJet;
}
