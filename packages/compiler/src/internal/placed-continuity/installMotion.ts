import type { IAutoMovieCompilerMotion } from "@automovie/interface";
import { AutoMovieKinematicsMotion } from "@automovie/kinematics";

import { presentation } from "../effect-runtime/presentation";

/**
 * Bind the motion family, with the continuity of placed things beside the measurements of
 * physics. It reads no declaration, so every request gets the same operations.
 */
export function installMotion(): () => IAutoMovieCompilerMotion {
  return AutoMovieKinematicsMotion.install(presentation);
}
