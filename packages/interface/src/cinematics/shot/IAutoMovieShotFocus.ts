import type { IAutoMovieShotDistance } from "./IAutoMovieShotDistance";
import type { IAutoMovieShotJoint } from "./IAutoMovieShotJoint";

/** Positive axial depth at the actual pose. Blender camera.cc:303–327. */
export type IAutoMovieShotFocus = IAutoMovieShotDistance | IAutoMovieShotJoint;
