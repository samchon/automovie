import type { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";

/** A target that is laid. */
export interface INumberedTarget extends AutoMovieKinematicsApproachLaying.ITarget {
  /** Its number in the request. */
  readonly number: number;
}
