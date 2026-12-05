import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanArmObservationArcsRate } from "./IHumanArmObservationArcsRate";
import { prepareHumanArmObservationArcs } from "./prepareHumanArmObservationArcs";

/**
 * The longest of the elbow's, the wrist's and the middle fingertip's arcs on
 * the joint-space blend from one arm to another, read on an actual solved
 * base as `reachingPose` reads them.
 * Parameter body: The unchanged body whose rig admits every probe sample.
 * Parameter side: The measured arm.
 * Returns: The reader of metres, at the actual canonical base pose and the
 * starting and ending arm rotations.
 */
export function prepareHumanArmObservationLongest(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  base: IAutoMoviePose,
  from: IAutoMovieMotionHumanArmClearance.IArm,
  to: IAutoMovieMotionHumanArmClearance.IArm,
) => number {
  const arcs: ReturnType<typeof prepareHumanArmObservationArcs> =
    prepareHumanArmObservationArcs(body, side, false);
  return (
    base: IAutoMoviePose,
    from: IAutoMovieMotionHumanArmClearance.IArm,
    to: IAutoMovieMotionHumanArmClearance.IArm,
  ): number => {
    const { elbow, wrist, tip }: IHumanArmObservationArcsRate = arcs(
      base,
      from,
      to,
    );
    return Math.max(elbow, wrist, tip);
  };
}
