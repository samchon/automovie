import type { IAutoMovieSolveHalfPlaneProgram } from "@automovie/interface";

/**
 * One placed obstacle's half-plane.
 */
export interface IObstacle {
  (
    px: number,
    pz: number,
    vx: number,
    vz: number,
    wx: number,
    wz: number,
    r: number,
    top: number,
  ): IAutoMovieSolveHalfPlaneProgram.ILine | null;
}
