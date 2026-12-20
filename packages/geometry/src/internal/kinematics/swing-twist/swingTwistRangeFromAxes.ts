import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieJointRotationFrame,
} from "@automovie/interface";

import { HUMANOID_REST_FRAMES } from "../../humanoid-rom/HUMANOID_REST_FRAMES";

export function swingTwistRangeFromAxes(
  bone: AutoMovieHumanoidBone,
  axes: IAutoMovieJointAxes | undefined,
): IAutoMovieJointRotationFrame | undefined {
  return axes === undefined
    ? undefined
    : { axes, frame: HUMANOID_REST_FRAMES[bone] };
}
