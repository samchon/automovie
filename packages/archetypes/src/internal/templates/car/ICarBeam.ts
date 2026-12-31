import type { IAutoMovieColor } from "@automovie/interface";

/** Beam of one head lamp. */
export interface ICarBeam {
  readonly color?: Pick<IAutoMovieColor, "r" | "g" | "b">;
  readonly intensity: number;
  readonly range: number;
  readonly cone: number;
  readonly full: number;
}
