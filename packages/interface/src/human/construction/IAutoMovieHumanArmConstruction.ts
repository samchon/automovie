import type { IAutoMovieHumanHandMeasures } from "../anthropometry/IAutoMovieHumanHandMeasures";

/** Arm and hand measurements of one person. */
export namespace IAutoMovieHumanArmConstruction {
  /** What an arm reads. */
  export interface IInputs {
    /** Upper arm length. */
    upper: number;

    /** Lower arm length. */
    lower: number;

    /** Biceps tape. */
    bicep: number;

    /** Elbow tape. */
    elbow: number;

    /** Forearm tape. */
    forearm: number;

    /** Wrist tape. */
    wrist: number;

    /** Hand tape. */
    circumference: number;

    /** Masculine-feminine control. */
    sex: number;

    /** Left hand. */
    left: IAutoMovieHumanHandMeasures;

    /** Right hand. */
    right: IAutoMovieHumanHandMeasures;

    /** Calibration millimetres per world millimetre. */
    scale: number;
  }

  /** Arm and hand dimensions with the shoulder breadth, calibration mm. */
  export interface IShoulderInputs extends IInputs {
    /** Full shoulder breadth across both deltoids, calibration mm. */
    bideltoid: number;
  }
}
