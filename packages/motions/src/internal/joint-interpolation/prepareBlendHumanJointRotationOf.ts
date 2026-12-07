import {
  AutoMovieEngineKinematicsJointRotation,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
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
    typeof AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis
  > = AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
    basis,
    rest,
  );
  return (of: readonly [number, number, number]): IAutoMovieQuaternion =>
    AutoMovieEngineQuaternion.normalize(
      compose({ flexion: of[0], abduction: of[1], twist: of[2] }),
    );
}
