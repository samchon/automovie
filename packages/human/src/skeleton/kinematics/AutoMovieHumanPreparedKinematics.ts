import type {
  IAutoMovieHumanJointCentres,
  IAutoMovieHumanNeutral,
  IAutoMovieHumanPreparedKinematics,
} from "@automovie/interface";

import { humanPreparedKinematicsPrepare } from "../../internal/kinematics/prepared-kinematics/humanPreparedKinematicsPrepare";

/**
 * One body's clinical FK law, shared by complete snapshots and fixed-bone
 * projections.
 */
export namespace AutoMovieHumanPreparedKinematics {
  /**
   * Prepare forward kinematics for fixed neutral joints and their body scale.
   * Supply the fixed neutral frame data, calibration-to-metre scale and
   * dimensionless body scale. The returned evaluator can project selected bones
   * and their ancestors. Pose evaluations return placements and clamp records
   * with owned arrays.
   */
  export function prepare(
    joints: IAutoMovieHumanJointCentres.IJoint[],
    neutral: IAutoMovieHumanNeutral.IOutput,
    scale: number,
    mmScale: number,
  ): IAutoMovieHumanPreparedKinematics.IPrepared {
    return humanPreparedKinematicsPrepare(joints, neutral, scale, mmScale);
  }
}
