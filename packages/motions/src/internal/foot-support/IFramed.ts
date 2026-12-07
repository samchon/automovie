import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The frame a leg is keyed in, with its inverse readings.
 */
export interface IFramed {
  frame: IAutoMovieRigidTransform;
  local: (point: IAutoMovieVector3) => IAutoMovieVector3;
  inverse: IAutoMovieRigidTransform["rotation"];
}
