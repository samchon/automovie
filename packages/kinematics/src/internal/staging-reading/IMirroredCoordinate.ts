import type { IAutoMovieRigCoordinate } from "@automovie/interface";

/** The image of a coordinate. Its value is `factor` times the value plus `offset`. */
export interface IMirroredCoordinate extends IAutoMovieRigCoordinate {
  /** Factor on the value and on its rate. `null` when the parts of a share have unlike ones. */
  readonly factor: number | null;

  /** What is added to the value. */
  readonly offset: number;
}
