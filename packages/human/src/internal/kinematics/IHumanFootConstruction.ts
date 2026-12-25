import type { IHumanFootFrame } from "../body-anatomy/IHumanFootFrame";

/** Dimensions of a person's two feet. */
export namespace IHumanFootConstruction {
  /** What the feet read. */
  export interface IInputs {
    /** Left foot. */
    left: IHumanFootFrame.IDimensions;

    /** Right foot. */
    right: IHumanFootFrame.IDimensions;
  }
}
