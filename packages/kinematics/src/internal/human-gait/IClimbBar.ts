import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A branch, bole, rope or bar that hands and feet hold. */
export interface IClimbBar {
  /** Its frame, the bar along +X and the origin in its middle. */
  frame: IAutoMovieRigidTransform;

  /** Metres from end to end. */
  length: number;
}
