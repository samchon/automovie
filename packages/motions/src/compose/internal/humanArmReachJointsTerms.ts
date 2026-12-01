import type {
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
} from "@automovie/interface";
import type { IHumanArmReachJointsFreeAngles } from "./IHumanArmReachJointsFreeAngles";
import type { IHumanArmReachJointsRanges } from "./IHumanArmReachJointsRanges";

/*
 * F's terms (section 3.3): the shoulder's three angles, the hand's flexion
 * and abduction and the distal twist against the forearm's twist range; an
 * axis with no range (an immobile one) is no term.
 * Parameter free: The free angles.
 * Parameter ranges: The joints' ranges.
 * Returns: Each term's angle and range.
 */
export function humanArmReachJointsTerms(free: IHumanArmReachJointsFreeAngles, ranges: IHumanArmReachJointsRanges): (readonly [number, IAutoMovieAngleRange])[] {
  const out: (readonly [number, IAutoMovieAngleRange])[] = [];
  function add(value: IAutoMovieJointPose["flexion"] | undefined, range: IAutoMovieJointConstraint["flexion"] | undefined): void {
    if (range !== null && range !== undefined) out.push([value ?? 0, range]);
  }
  add(free.upper.flexion, ranges.upper?.flexion);
  add(free.upper.abduction, ranges.upper?.abduction);
  add(free.upper.twist, ranges.upper?.twist);
  add(free.effector.flexion, ranges.hand?.flexion);
  add(free.effector.abduction, ranges.hand?.abduction);
  add(free.effector.twist, ranges.lower?.twist);
  return out;
}
