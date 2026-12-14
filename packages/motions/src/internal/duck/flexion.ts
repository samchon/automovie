import { AutoMovieCoreKinematics } from "@automovie/core";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** A joint's flexion range's end, degrees. */
export function flexion(bone: AutoMovieHumanoidBone): number {
  return (
    AutoMovieCoreKinematics.getConstraint(bone, null)?.flexion?.max ?? 0
  );
}
