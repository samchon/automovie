import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Rotation placing a bow's `grip` affordance frame (local `+X` up the stave,
 * `+Y` toward the archer's string side, `+Z` across the stave) inside the
 * sighting eye's aimed frame (`+Y` toward target, `+Z` up, `+X` archer's right)
 * so the bow stands upright and its back (`-Z_bow`) points along the line of aim.
 */
export const ARCHERY_BOW_AIM_ROTATION: IAutoMovieQuaternion =
  AutoMovieEngineMath.quaternionFromBasis(
    { x: 0, y: 0, z: 1 },
    { x: 0, y: -1, z: 0 },
    { x: 1, y: 0, z: 0 },
  );
