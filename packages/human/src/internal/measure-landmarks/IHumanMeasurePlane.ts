import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Plane in which a measure of a person is taken, in millimetres: left, up and forward. */
export interface IHumanMeasurePlane {
  /** Point on the bone of the part that is measured. */
  readonly point: AutoMovieVector3Tuple;
  /** Of length 1. A level plane has it upwards, and one across a limb down the limb. */
  readonly normal: AutoMovieVector3Tuple;
}
