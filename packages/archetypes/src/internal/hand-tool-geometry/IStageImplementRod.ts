import type { IAutoMovieModelElement } from "@automovie/interface";

/** One round rod of a field implement. */
export interface IStageImplementRod extends Omit<
  IAutoMovieModelElement,
  "shape"
> {
  /** Radius in metres. */
  radius: number;

  /** Length along the implement in metres. */
  height: number;
}
