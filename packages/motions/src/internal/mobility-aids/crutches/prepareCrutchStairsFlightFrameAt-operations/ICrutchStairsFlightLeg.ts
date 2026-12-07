import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One crutch move: its window, its first level, the run to its second and
 * the frame after it.
 */
export interface ICrutchStairsFlightLeg {
  start: number;
  end: number;
  duration: number;
  a: IAutoMovieVector3;
  run: number;
  rested: IAutoMovieRigidTransform;
}
