import type { IAutoMovieCompilerMotion } from "@automovie/interface";
import { AutoMovieKinematicsMotion } from "@automovie/kinematics";
import { AutoMoviePhysicsInspection } from "@automovie/physics";

import { measureContinuity } from "./measureContinuity";

/**
 * Bind the motion family, with the continuity of placed things beside the measurements of
 * physics. It reads no declaration, so every request gets the same operations.
 */
export function installMotion(): () => IAutoMovieCompilerMotion {
  const family: IAutoMovieCompilerMotion = Object.freeze({
    ...AutoMovieKinematicsMotion.install()(),
    audit: Object.freeze({
      inspection: Object.freeze({
        ...AutoMoviePhysicsInspection,
        continuity: measureContinuity,
      }),
    }),
  });
  return () => family;
}
