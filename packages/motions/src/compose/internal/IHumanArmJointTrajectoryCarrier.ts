import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import type { IHumanArmJointTrajectoryInput } from "./IHumanArmJointTrajectoryInput";

/*
 * A plan's joint-space carrier (`carrier`).
 */
export interface IHumanArmJointTrajectoryCarrier {
  /*
   * Whether the knot trajectory is solved: from then on a carry reads no held
   * angles, so the law need not give them.
   */
  solved: boolean;

  /*
   * The carried posture at a second: the knot trajectory once prepared, the
   * joint-space carry of the second before.
   * Parameter seconds: The plan's second.
   * Parameter input: The carry's inputs there.
   * Parameter resolution: Optional same-body FK source.
   * Parameter projection: Optional same-body ROM projector.
   * Returns: The posture.
   */
  carry(
    seconds: number,
    input: IHumanArmJointTrajectoryInput,
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanPosture;

  /*
   * Solve the knot trajectory from the plan's own posture over the stretches it
   * carries on.
   * Parameter stretches: The stretches, each its first and last second, ascending
   * and apart.
   * Parameter posture: The plan's posture, read at each knot.
   */
  prepare(
    stretches: readonly (readonly [number, number])[],
    posture: (seconds: number) => IAutoMovieMotionHumanPosture,
  ): void;
}
