import type { IAutoMovieHumanFootFrame } from "../limb/IAutoMovieHumanFootFrame";

/** Dimensions of a person's two feet. */
export namespace IAutoMovieHumanFootConstruction {
  /** What the feet read. */
  export interface IInputs {
    /** Left foot. */
    left: IAutoMovieHumanFootFrame.IDimensions;

    /** Right foot. */
    right: IAutoMovieHumanFootFrame.IDimensions;
  }
}
