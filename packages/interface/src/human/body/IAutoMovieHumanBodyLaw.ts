import type { IAutoMovieHumanArmConstruction } from "../construction/IAutoMovieHumanArmConstruction";
import type { IAutoMovieHumanFootConstruction } from "../construction/IAutoMovieHumanFootConstruction";
import type { IAutoMovieHumanLegConstruction } from "../construction/IAutoMovieHumanLegConstruction";

/** The limb measurements that place a person's joints. */
export namespace IAutoMovieHumanBodyLaw {
  /** Arm, leg and foot measurements of one person. */
  export interface ILimbInputs {
    /** Stature in calibration mm. */
    stature: number;

    /** Leg tapes, anatomical controls and calibration scale. */
    legs: IAutoMovieHumanLegConstruction.IInputs;

    /** Arm tapes and each hand's own dimensions, calibration mm. */
    arms: IAutoMovieHumanArmConstruction.IShoulderInputs;

    /** Each foot's own dimensions, calibration mm. */
    feet: IAutoMovieHumanFootConstruction.IInputs;

    /** Crotch height by the inseam definition, calibration mm. */
    crotch: number;
  }
}
