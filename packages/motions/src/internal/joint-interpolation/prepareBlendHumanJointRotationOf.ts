import {
  AutoMovieCoreKinematicsJointRotation,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IHumanJointBlendFrame } from "./IHumanJointBlendFrame";

/** Bind the clinical-to-quaternion conversion in the joint's fixed basis. */
export function prepareBlendHumanJointRotationOf({
  basis,
  rest,
}: IHumanJointBlendFrame): (
  of: readonly [number, number, number],
) => IAutoMovieQuaternion {
  const compose: ReturnType<
    typeof AutoMovieCoreKinematicsJointRotation.prepareJointToQuaternionOnBasis
  > = AutoMovieCoreKinematicsJointRotation.prepareJointToQuaternionOnBasis(
    basis,
    rest,
  );
  return (of: readonly [number, number, number]): IAutoMovieQuaternion =>
    AutoMovieCoreQuaternion.normalize(
      compose({ flexion: of[0], abduction: of[1], twist: of[2] }),
    );
}
