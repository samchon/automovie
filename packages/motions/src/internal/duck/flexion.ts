import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** A joint's flexion range's end, degrees. */
export function flexion(bone: AutoMovieHumanoidBone): number {
  return (
    AutoMovieEngineKinematics.getConstraint(bone, null)?.flexion?.max ?? 0
  );
}
