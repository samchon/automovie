import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareHumanSampledTrajectory } from "../../posture/internal/prepareHumanSampledTrajectory";

/*
 * A support interval's root lift over its share, planned once and read by every
 * displayed sample (`prepareSupportInterval`): the lift that clears the held
 * legs of the floor is fitted exactly at knots AutoKnots places over the share
 * (Vitenti et al. 2024, arXiv:2412.13423; `prepareHumanSampledTrajectory`) to the
 * limb solver's millimetre (`HUMAN_ARM_TRAJECTORY_TOLERANCE`), no finer than
 * the share one frame of the display's grid takes, and read between them from
 * the knots' minimum-jerk trajectory (Flash and Hogan 1985). Its interpolation and
 * Simpson integral tests both read each tested middle, so a lift that rises and
 * falls between two knots fails the integral test even where the middle lies on
 * the line through them.
 * Parameter least: The share of the interval one frame of the grid takes: the frame
 * grid's interval over the interval's seconds.
 * Parameter exact: The exact root lift at a share.
 * Returns: The trajectory's reader.
 */
export function prepareSupportLiftTrajectory(
  least: number,
  exact: PrepareSupportLiftTrajectoryExact,
): IPrepareSupportLiftTrajectoryTrajectory {
  const trajectory: (ratio: number) => number[] = prepareHumanSampledTrajectory({
    start: 0,
    end: 1,
    sample: (ratio: number): number[] => [exact(ratio)],
    tolerance: {
      kind: "absolute",
      absolute: HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000,
    },
    step: least,
  });
  return {
    read: (ratio: number): number => trajectory(ratio)[0]!,
  };
}

/*
 * Companion types of prepareSupportLiftTrajectory.
 */

/*
 * The exact root lift at a share of the interval, metres.
 */
export type PrepareSupportLiftTrajectoryExact = (ratio: number) => number;

/*
 * A planned lift: its reader.
 */
export interface IPrepareSupportLiftTrajectoryTrajectory {
  /*
   * The lift at a share, metres, read from the prepared knots.
   */
  read(ratio: number): number;
}
