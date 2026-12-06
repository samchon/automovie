import type {
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieEngineDefaultJointAxes } from "../../../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineKinematicsJointRotation } from "../../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { normalizeClinicalJointAxes } from "../joint-axes/normalizeClinicalJointAxes";
import { refusedOnUse } from "../joint-axes/refusedOnUse";

/**
 * Prepare one bone's composer of its clinical angles on its axes and rest
 * frame; a basis that refuses refuses that bone's own joints alone.
 *
 * @param axes The bone's basis, or undefined for the default one.
 * @param frame The bone's clinical rest frame, where it has one.
 * @returns The composer of the bone's bone-local rotation.
 */
export function prepareJointComposer(
  axes: IAutoMovieJointAxes | undefined,
  frame: IAutoMovieRestFrame | undefined,
): AutoMovieEngineKinematicsJointRotation.IComposer {
  return refusedOnUse<AutoMovieEngineKinematicsJointRotation.IComposer>(
    axes,
    "jointToQuaternion axes",
    (): AutoMovieEngineKinematicsJointRotation.IComposer =>
      AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
        normalizeClinicalJointAxes(
          axes ?? AutoMovieEngineDefaultJointAxes,
          "jointToQuaternion axes",
        ),
        frame,
      ),
    (
      refuse: () => never,
    ): AutoMovieEngineKinematicsJointRotation.IComposer => refuse,
  );
}
