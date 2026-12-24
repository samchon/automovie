import type { IHumanHandMeasures } from "../body-anatomy/IHumanHandMeasures";

/** Arm and hand measurements of one person. */
export namespace IHumanArmConstruction {
  /** What an arm reads, in millimetres. */
  export interface IInputs {
    /** Upper arm length. */
    upper: number;

    /** Lower arm length. */
    lower: number;

    /** Left hand. */
    left: IHumanHandMeasures;

    /** Right hand. */
    right: IHumanHandMeasures;
  }
}
