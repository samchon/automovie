import type { AutoMovieBodySide } from "@automovie/interface";

import type { IHumanArmConstruction } from "../kinematics/IHumanArmConstruction";
import type { IHumanFootConstruction } from "../kinematics/IHumanFootConstruction";
import type { IHumanLegHeights } from "../leg/IHumanLegHeights";

/** The limb measurements that place a person's joints. */
export namespace IHumanBodyLaw {
  /** Arm, hand and foot measurements of one person, in millimetres. */
  export interface ILimbInputs {
    /** Lengths of each arm's two bones and each hand's own dimensions. */
    arms: IHumanArmConstruction.IInputs;

    /** Each foot's own dimensions. */
    feet: IHumanFootConstruction.IInputs;

    /** Crotch height of the trunk by the inseam definition. */
    crotch: number;

    /** Heights of the hip and the knee of each leg. */
    legs: Readonly<Record<AutoMovieBodySide, IHumanLegHeights.IOutput>>;
  }
}
