import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanBendPreparationGoal } from "./IHumanBendPreparationGoal";

/*
 * Two original numerical queries on one fixed body/trunk/side geometry.
 */
export interface IHumanBendPreparationPrepared {
  /*
   * Run the original legality-first then least-strain sweep for this wrist.
   */
  solve: (goal: IHumanBendPreparationGoal) => IAutoMovieVector3;

  /*
   * Run the original elbow-side-ranked sweep and report its legal strain.
   */
  strain: (goal: IHumanBendPreparationGoal, bend: IAutoMovieVector3) => number;
}
