import type { IAutoMovieHumanHandMeasures } from "../anthropometry/IAutoMovieHumanHandMeasures";

/** Arm and hand measurements of one person. */
export namespace IAutoMovieHumanArmConstruction {
  /** What an arm reads, in millimetres. */
  export interface IInputs {
    /** Upper arm length. */
    upper: number;

    /** Lower arm length. */
    lower: number;

    /** Left hand. */
    left: IAutoMovieHumanHandMeasures;

    /** Right hand. */
    right: IAutoMovieHumanHandMeasures;
  }
}
