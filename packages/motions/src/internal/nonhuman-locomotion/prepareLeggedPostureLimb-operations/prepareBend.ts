import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { PostureBend } from "../PostureBend";

/**
 * Select the raised knee branch when the hind limb folds under the haunches.
 * Ozz Animation's two-bone IK accepts a pole independent of the parent frame
 * (744eb9d, samples/two_bone_ik/sample_two_bone_ik.cc). Pass the pole outward
 * during the transition so it does not cross the sagittal reach line when the
 * standing and seated directions project to opposite sides of that line.
 */
export function prepareBend(
  neutral: IAutoMovieVector3,
  side: "left" | "right",
): PostureBend {
  const outward: number = side === "left" ? 1 : -1;
  const departure: number = Math.sin(
    (AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
  );
  return (
    carrier: IAutoMovieRigidTransform,
    weight: number,
  ): IAutoMovieVector3 | undefined => {
    if (weight <= 0) return undefined;
    const standing: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      carrier.rotation,
      neutral,
    );
    return {
      x: standing.x * (1 - weight) + outward * (Math.sin(Math.PI * weight) + weight * departure),
      y: standing.y * (1 - weight) + weight,
      z: standing.z * (1 - weight),
    };
  };
}
