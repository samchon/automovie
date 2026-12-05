import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanArmTrajectory,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type {
  IHumanArmTrajectoryKnotRates,
} from "./IHumanArmTrajectoryKnotRates";
import {
  prepareBoundedHumanArmKnotRates,
} from "./prepareBoundedHumanArmKnotRates";
import { prepareEncodeHumanArm } from "../../arm-placement/prepareEncodeHumanArm";
import { prepareHumanArmTrajectoryEvaluate } from "../solver/prepareHumanArmTrajectoryEvaluate";
import { prepareHumanArmTrajectoryPlayback } from "./prepareHumanArmTrajectoryPlayback";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import { prepareRanged as humanArmTrajectoryModelPrepareRanged } from "../human-arm-trajectory-model/prepareRanged";

/**
 * Read independently prepared arms as one trajectory on its original frame
 * grid.
 * Parameter context: The complete coupled context, including its pace and swept
 * pairs.
 * Returns: The reader, from each candidate arm's clinical-angle reader in
 * context order, of the coupled interpolant when it meets the full model, or
 * undefined.
 */
export function prepareCertifyHumanArmTracks(
  context: IHumanArmTrajectoryModelContext,
): (
  tracks: readonly IAutoMovieMotionHumanArmTrajectory.Trajectory[],
) => IAutoMovieMotionHumanArmTrajectory.Trajectory[] | undefined {
  const ranged: readonly ReturnType<
    typeof humanArmTrajectoryModelPrepareRanged
  >[] = context.setups.map(
    (
      _: IAutoMovieMotionHumanArmGeometry.ISetup,
      arm: number,
    ): ReturnType<typeof humanArmTrajectoryModelPrepareRanged> =>
      humanArmTrajectoryModelPrepareRanged(context, arm),
  );
  const encode: readonly ReturnType<typeof prepareEncodeHumanArm>[] =
    context.setups.map(
      (
        setup: IAutoMovieMotionHumanArmGeometry.ISetup,
      ): ReturnType<typeof prepareEncodeHumanArm> =>
        prepareEncodeHumanArm(setup),
    );
  const evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> =
    prepareHumanArmTrajectoryEvaluate(context);
  return (
    tracks: readonly IAutoMovieMotionHumanArmTrajectory.Trajectory[],
  ): IAutoMovieMotionHumanArmTrajectory.Trajectory[] | undefined => {
    const coordinates: number[][][] = tracks.map(
      (
        track: IAutoMovieMotionHumanArmTrajectory.Trajectory,
        arm: number,
      ): number[][] =>
        context.times.map((t: number, index: number): number[] =>
          index === 0
            ? [...context.rest[arm]!]
            : index === context.n - 1 && !context.open
              ? [...context.back[arm]!]
              : ranged[arm]!(encode[arm]!(track(t))),
        ),
    );
    if (evaluate(coordinates).worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE)
      return undefined;
    const rates: IHumanArmTrajectoryKnotRates =
      prepareBoundedHumanArmKnotRates(context)(coordinates);
    return tracks.map(
      (
        _: IAutoMovieMotionHumanArmTrajectory.Trajectory,
        arm: number,
      ): IAutoMovieMotionHumanArmTrajectory.Trajectory =>
        prepareHumanArmTrajectoryPlayback(
          context.setups,
          context.times,
          coordinates,
          arm,
          rates,
        ),
    );
  };
}
