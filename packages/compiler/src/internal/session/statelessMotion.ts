import type { IAutoMovieCompilerMotion } from "@automovie/interface";
import { AutoMovieKinematicsMotion } from "@automovie/kinematics";

import { measureContinuity } from "../placed-continuity/measureContinuity";

/**
 * Return the operations of motion that read their input alone, without opening a compiler
 * session, registering queries, or allocating a disposable installation factory closure.
 */
export function statelessMotion(): IAutoMovieCompilerMotion {
  return AutoMovieKinematicsMotion.create(measureContinuity);
}
