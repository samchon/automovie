import type { IAutoMovieHumanArmConstruction } from "../construction/IAutoMovieHumanArmConstruction";
import type { IAutoMovieHumanFootConstruction } from "../construction/IAutoMovieHumanFootConstruction";

/** The limb measurements that place a person's joints. */
export namespace IAutoMovieHumanBodyLaw {
  /** Arm, hand and foot measurements of one person, in millimetres. */
  export interface ILimbInputs {
    /** Stature. */
    stature: number;

    /** Length of the arm's two bones and each hand's own dimensions. */
    arms: IAutoMovieHumanArmConstruction.IInputs;

    /** Each foot's own dimensions. */
    feet: IAutoMovieHumanFootConstruction.IInputs;

    /** Crotch height by the inseam definition. */
    crotch: number;
  }
}
