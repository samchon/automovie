import type { AutoMovieBodySide } from "@automovie/interface";

import type { IHumanHandMeasures } from "../body-anatomy/IHumanHandMeasures";

/** Arm and hand measurements of one person. */
export namespace IHumanArmConstruction {
  /** What an arm reads, in millimetres. */
  export interface IInputs {
    /** Upper arm length of each side. */
    upper: Readonly<Record<AutoMovieBodySide, number>>;

    /** Lower arm length of each side. */
    lower: Readonly<Record<AutoMovieBodySide, number>>;

    /** Left hand. */
    left: IHumanHandMeasures;

    /** Right hand. */
    right: IHumanHandMeasures;
  }
}
