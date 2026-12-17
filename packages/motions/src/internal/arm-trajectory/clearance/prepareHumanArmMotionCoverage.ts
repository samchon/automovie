import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import { HUMAN_ARM_EXCESS_CROSSING } from "../solver/HUMAN_ARM_EXCESS_CROSSING";
import { HUMAN_ARM_MOTION_BOUND_ROUNDING } from "./HUMAN_ARM_MOTION_BOUND_ROUNDING";
import type { IHumanArmMotionBoundComparison } from "./IHumanArmMotionBoundComparison";
import type { IHumanArmMotionBoundRead } from "./IHumanArmMotionBoundRead";
import { prepareHumanArmMotionWithinBounds } from "./prepareHumanArmMotionWithinBounds";

/**
 * Whether a configuration is valid by another's reading alone: read at the
 * same waypoint without its task points, its coordinate terms within
 * `TOLERANCE`, each segment's points moved less than its pairs' margin, and
 * the two arms' points, together, less than their pairs' margin, each less
 * the rounding of a read distance. False asks for its own reading; it never
 * means invalid.
 * Parameter c: The context.
 * Returns: The reader, at the reading, of the reader of whether a
 * configuration is certified valid.
 */
export function prepareHumanArmMotionCoverage(
  c: IHumanArmTrajectoryModelContext,
): (
  from: IHumanArmMotionBoundRead,
) => (
  to: IHumanArmMotionBoundComparison,
) => boolean {
  const withins: readonly (readonly ReturnType<typeof prepareHumanArmMotionWithinBounds>[])[] =
    c.frames.map(
      (
        frames: readonly IAutoMovieMotionHumanArmGeometry.IFrame[],
        a: number,
      ): ReturnType<typeof prepareHumanArmMotionWithinBounds>[] =>
        frames.map(
          (
            _: IAutoMovieMotionHumanArmGeometry.IFrame,
            k: number,
          ): ReturnType<typeof prepareHumanArmMotionWithinBounds> => prepareHumanArmMotionWithinBounds(c, a, k),
        ),
    );
  return (
    from: IHumanArmMotionBoundRead,
  ): ((
    to: IHumanArmMotionBoundComparison,
  ) => boolean) => {
    const arms: readonly ReturnType<typeof prepareHumanArmMotionWithinBounds>[] = withins.map(
      (
        waypoints: readonly ReturnType<typeof prepareHumanArmMotionWithinBounds>[],
      ): ReturnType<typeof prepareHumanArmMotionWithinBounds> => waypoints[from.k]!,
    );
    const crossing: number =
      from.margins[HUMAN_ARM_EXCESS_CROSSING]! -
        HUMAN_ARM_MOTION_BOUND_ROUNDING;
    return (to: IHumanArmMotionBoundComparison): boolean => {
      if (to.tasks || to.k !== from.k || !to.ranged) return false;
      let moved: number = 0;
      for (let a: number = 0; a < to.chains.length; ++a) {
        const arm: number | undefined = arms[a]!(
          from.chains[a]!,
          to.chains[a]!,
          from.margins,
        );
        if (arm === undefined) return false;
        moved += arm;
      }
      return to.chains.length < 2 || 1000 * moved < crossing;
    };
  };
}
