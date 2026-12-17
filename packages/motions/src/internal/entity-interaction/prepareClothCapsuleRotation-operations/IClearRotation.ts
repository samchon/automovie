import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The angular phase at a fixed key and its constant-rate playback. */
export interface IClearRotation {
  readonly pivot: IAutoMovieVector3;
  angle(): number;
  pose(
    origin: IAutoMovieVector3,
    phase: number,
    fraction: number,
  ): IAutoMovieRigidTransform;
}
