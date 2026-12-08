import type {
  IAutoMovieJointConstraint,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

import { prepareHeld } from "./prepareHeld";

/**
 * A reader of whether the effector joint's reading is shown unchanged by the
 * joint projection.
 */
export function prepareHolds({
  flexion,
  abduction,
  twist,
}: IAutoMovieJointConstraint): (
  read: IAutoMovieResolvedJointAngles,
) => boolean {
  const holdsFlexion: (angle: number) => boolean = prepareHeld(flexion);
  const holdsAbduction: (angle: number) => boolean = prepareHeld(abduction);
  const holdsTwist: (angle: number) => boolean = prepareHeld(twist);
  return (read: IAutoMovieResolvedJointAngles): boolean =>
    holdsFlexion(read.flexion) &&
    holdsAbduction(read.abduction) &&
    holdsTwist(read.twist);
}
