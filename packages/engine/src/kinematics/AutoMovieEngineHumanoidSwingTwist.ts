import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMoviePreparedJointRotationFrame,
} from "@automovie/interface";

import { AutoMovieEngineDefaultHumanoidRom } from "../rom/AutoMovieEngineDefaultHumanoidRom";
import { AutoMovieEngineBoneNames } from "./AutoMovieEngineBoneNames";
import { AutoMovieEngineHumanoidJointAxes } from "./AutoMovieEngineHumanoidJointAxes";
import { AutoMovieEngineHumanoidRestFrame } from "../rom/AutoMovieEngineHumanoidRestFrame";
import { AutoMovieEngineSwingTwistBasis } from "./AutoMovieEngineSwingTwistBasis";
import { AutoMovieEngineSwingTwistRegion } from "./AutoMovieEngineSwingTwistRegion";

/**
 * The humanoid tables' own frame of every bone whose default constraint gates
 * it by swing and twist, prepared with its region, at the bone's
 * `AutoMovieEngineBoneIndex`; absent for any other bone.
 */
export const AutoMovieEngineHumanoidSwingTwist: readonly (
  | IAutoMoviePreparedJointRotationFrame
  | undefined
)[] = AutoMovieEngineBoneNames.map(
  (
    bone: AutoMovieHumanoidBone,
  ): IAutoMoviePreparedJointRotationFrame | undefined => {
    const axes: IAutoMovieJointAxes | undefined =
      AutoMovieEngineHumanoidJointAxes[bone];
    const constraint: IAutoMovieJointConstraint | undefined =
      AutoMovieEngineDefaultHumanoidRom[bone];
    if (
      axes === undefined ||
      constraint === undefined ||
      constraint.swingTwist === undefined ||
      constraint.swingTwist === null
    )
      return undefined;
    const joint: IAutoMovieJointRotationFrame = {
      axes,
      frame: AutoMovieEngineHumanoidRestFrame[bone],
    };
    return {
      ...joint,
      region: AutoMovieEngineSwingTwistRegion.prepare(constraint, joint),
      swing: AutoMovieEngineSwingTwistBasis.of(axes),
    };
  },
);
