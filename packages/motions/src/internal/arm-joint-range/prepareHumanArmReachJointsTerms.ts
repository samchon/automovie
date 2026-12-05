import type {
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
} from "@automovie/interface";

import type { IHumanArmReachJointsFreeAngles } from "./IHumanArmReachJointsFreeAngles";
import type { IHumanArmReachJointsRanges } from "./IHumanArmReachJointsRanges";

/**
 * F's terms (section 3.3): the shoulder's three angles, the hand's flexion
 * and abduction and the distal twist against the forearm's twist range; an
 * axis with no range (an immobile one) is no term.
 * Parameter ranges: The joints' ranges.
 * Returns: The terms, each the reader of its angle and range, at the free angles.
 */
export function prepareHumanArmReachJointsTerms(
  ranges: IHumanArmReachJointsRanges,
): ((
  free: IHumanArmReachJointsFreeAngles,
) => readonly [number, IAutoMovieAngleRange])[] {
  const { upper, lower, hand }: IHumanArmReachJointsRanges = ranges;
  return [
    ...term(upper?.flexion, (free) => free.upper.flexion),
    ...term(upper?.abduction, (free) => free.upper.abduction),
    ...term(upper?.twist, (free) => free.upper.twist),
    ...term(hand?.flexion, (free) => free.effector.flexion),
    ...term(hand?.abduction, (free) => free.effector.abduction),
    ...term(lower?.twist, (free) => free.effector.twist),
  ];
}

/**
 * One axis's term: its angle beside its range; none for an axis with no range.
 */
function term(
  range: IAutoMovieJointConstraint["flexion"] | undefined,
  angle: (
    free: IHumanArmReachJointsFreeAngles,
  ) => IAutoMovieJointPose["flexion"] | undefined,
): ((
  free: IHumanArmReachJointsFreeAngles,
) => readonly [number, IAutoMovieAngleRange])[] {
  return range === null || range === undefined
    ? []
    : [
        (
          free: IHumanArmReachJointsFreeAngles,
        ): readonly [number, IAutoMovieAngleRange] => [angle(free) ?? 0, range],
      ];
}
