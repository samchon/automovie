import type { IAutoMovieAngleRange } from "@automovie/interface";

/*
 * A variable of the fit: one free axis of one joint, by its bone's index.
 */
export interface IDigitVariable {
  index: number;
  link: number;
  axis: "flexion" | "abduction" | "twist";

  /*
   * The axis's range, clinical degrees; none when the joint has no constraint.
   */
  range: IAutoMovieAngleRange | null;
}
