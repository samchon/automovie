import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieSwingTwistBasis,
  IAutoMovieSwingTwistRegion,
} from "@automovie/interface";

import { AutoMovieEngineDefaultHumanoidRom } from "../rom/AutoMovieEngineDefaultHumanoidRom";
import { AutoMovieEngineHumanoidRestFrame } from "../rom/AutoMovieEngineHumanoidRestFrame";
import { AutoMovieEngineBoneNames } from "./AutoMovieEngineBoneNames";
import { AutoMovieEngineHumanoidJointAxes } from "./AutoMovieEngineHumanoidJointAxes";
import { AutoMovieEngineSwingTwistBasis } from "./AutoMovieEngineSwingTwistBasis";
import { AutoMovieEngineSwingTwistRegion } from "./AutoMovieEngineSwingTwistRegion";

/**
 * The humanoid tables' own frame of every bone whose default constraint gates
 * it by swing and twist, at the bone's `AutoMovieEngineBoneIndex`. Each region
 * is prepared on first read. Other bones have no entry.
 */
export const AutoMovieEngineHumanoidSwingTwist: readonly (
  | IDefaultSwingTwistFrame
  | undefined
)[] = AutoMovieEngineBoneNames.map(
  (
    bone: AutoMovieHumanoidBone,
  ): IDefaultSwingTwistFrame | undefined => {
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
    const swing: IAutoMovieSwingTwistBasis.IBasis =
      AutoMovieEngineSwingTwistBasis.of(axes);
    const joint: IAutoMovieJointRotationFrame = {
      axes,
      frame: AutoMovieEngineHumanoidRestFrame[bone],
      swing,
    };
    let region: IAutoMovieSwingTwistRegion | undefined;
    return {
      axes,
      constraint,
      frame: joint.frame,
      get region(): IAutoMovieSwingTwistRegion {
        // Region preparation calls kinematics and math after module initialization.
        return (region ??= AutoMovieEngineSwingTwistRegion.prepare(
          constraint,
          joint,
        ));
      },
      swing,
    };
  },
);

/*
 * A canonical frame exposes its constraint independently of the lazy region.
 */
interface IDefaultSwingTwistFrame extends IAutoMoviePreparedJointRotationFrame {
  readonly constraint: IAutoMovieJointConstraint;
}
