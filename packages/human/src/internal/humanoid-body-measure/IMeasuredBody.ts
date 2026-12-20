import type {
  IAutoMovieBodyMeasure,
  IAutoMovieHumanoidSurfaces,
} from "@automovie/interface";

export interface IMeasuredBody {
  /** The body's measure, metres and kilograms. */
  measure: IAutoMovieBodyMeasure;

  /** The body's surface frames and contact sockets. */
  surfaces: IAutoMovieHumanoidSurfaces.ISurfaces;
}
