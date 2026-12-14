import type {
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read fresh geometry or state at a second on the launch clock. */
export interface IBallisticProjectileKinematics {
  position(seconds: number): IAutoMovieVector3;
  velocity(seconds: number): IAutoMovieVector3;
  state(seconds: number): IAutoMovieProjectileState;
}
