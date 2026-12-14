import type {
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { DEFAULT_JOINT_AXES } from "../joint-axes/DEFAULT_JOINT_AXES";
import { normalizeClinicalJointAxes } from "../joint-axes/normalizeClinicalJointAxes";
import { refusedOnUse } from "../joint-axes/refusedOnUse";
import type { IJointComposer } from "../joint-rotation/IJointComposer";
import { prepareJointToQuaternionOnBasis } from "../joint-rotation/prepareJointToQuaternionOnBasis";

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
): IJointComposer {
  return refusedOnUse<IJointComposer>(
    axes,
    "jointToQuaternion axes",
    (): IJointComposer =>
      prepareJointToQuaternionOnBasis(
        normalizeClinicalJointAxes(
          axes ?? DEFAULT_JOINT_AXES,
          "jointToQuaternion axes",
        ),
        frame,
      ),
    (
      refuse: () => never,
    ): IJointComposer => refuse,
  );
}
