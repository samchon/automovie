import type { IHumanArmConstruction } from "../kinematics/IHumanArmConstruction";
import type { IHumanFootConstruction } from "../kinematics/IHumanFootConstruction";
import type { IHumanLegHeights } from "../leg/IHumanLegHeights";

/** The limb measurements that place a person's joints. */
export namespace IHumanBodyLaw {
  /** Arm, hand and foot measurements of one person, in millimetres. */
  export interface ILimbInputs {
    /** Stature. */
    stature: number;

    /** Length of the arm's two bones and each hand's own dimensions. */
    arms: IHumanArmConstruction.IInputs;

    /** Each foot's own dimensions. */
    feet: IHumanFootConstruction.IInputs;

    /** Crotch height by the inseam definition. */
    crotch: number;

    /** Heights of the hips and the knees, one for both legs. */
    legs: IHumanLegHeights.IOutput;
  }
}
