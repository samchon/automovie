import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IJointComposer } from "../joint-rotation/IJointComposer";
import { prepareJointToQuaternionOnBasis } from "../joint-rotation/prepareJointToQuaternionOnBasis";
import type { IPreparedJointConvention } from "./IPreparedJointConvention";

/** Convert the clinical angles in the prepared basis and compose the rotation. */
export function prepareAdmitPreparedJoint(
  convention: IPreparedJointConvention,
): (
  flexion: number | null,
  abduction: number | null,
  twist: number | null,
) => IAutoMovieQuaternion {
  const compose: IJointComposer =
    prepareJointToQuaternionOnBasis(
      convention.basis,
      convention.frame,
    );
  return (
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): IAutoMovieQuaternion => compose({ flexion, abduction, twist });
}
