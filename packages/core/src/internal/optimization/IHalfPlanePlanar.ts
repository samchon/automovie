import { type IAutoMovieSolveHalfPlaneProgram } from "@automovie/interface";

/** A planar solve's point and the half-plane it failed on. */
export interface IHalfPlanePlanar {
  failed: number;
  point: IAutoMovieSolveHalfPlaneProgram.IPoint;
}
