import type {
  AutoMovieHumanoidBone,
  AutoMovieJointTwistPlacement,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { prepareJointRomOvershoot } from "../../joint-rom/prepareJointRomOvershoot";
import { alternateRigJointAngles } from "../../pose-resolution/alternateRigJointAngles";
import type { IJointRotationScore } from "./IJointRotationScore";
import { boxJointOvershoot } from "./boxJointOvershoot";
import { prepareAlignJointAngles } from "./prepareAlignJointAngles";
import { prepareClinicalJointAngles } from "./prepareClinicalJointAngles";

/**
 * Prepare the lift of rig angles to the clinical reading with least overshoot.
 *
 * The alternate chart is read only when the principal overshoots, and ties
 * keep the principal.
 */
export function prepareLiftJointAngles(
  basis: IAutoMovieJointAxes,
  handed: 1 | -1,
  frame: IAutoMovieRestFrame | undefined,
  domain: IAutoMovieJointRotationDomain | undefined,
): (
  rig: IAutoMovieResolvedJointAngles,
) => IJointRotationScore {
  const clinicalAngles: (
    rig: IAutoMovieResolvedJointAngles,
  ) => IAutoMovieResolvedJointAngles = prepareClinicalJointAngles(frame);
  if (domain === undefined || domain.constraint === null)
    return (
      rig: IAutoMovieResolvedJointAngles,
    ): IJointRotationScore => ({
      angles: clinicalAngles(rig),
      overshoot: undefined,
    });

  // Both Euler readings of one rotation share its swing-twist status; the
  // unchanged three-angle box ranks only the readings the pose can report.
  const bone: AutoMovieHumanoidBone = domain.bone;
  const constraint: IAutoMovieJointConstraint = boxJointOvershoot(
    domain.constraint,
  );
  const boxed: boolean = constraint === domain.constraint;
  const score: (joint: IAutoMovieJointPose) => number =
    prepareJointRomOvershoot(bone, constraint);
  const align: (
    candidate: IAutoMovieResolvedJointAngles,
  ) => IAutoMovieResolvedJointAngles = prepareAlignJointAngles(constraint);
  const placement: AutoMovieJointTwistPlacement | undefined =
    basis.rotationOrder === "flexion-abduction-twist"
      ? undefined
      : basis.twistPlacement;
  const scratch: IAutoMovieJointPose = {
    bone,
    flexion: null,
    abduction: null,
    twist: null,
  };
  return (
    rig: IAutoMovieResolvedJointAngles,
  ): IJointRotationScore => {
    const principal: IAutoMovieResolvedJointAngles = clinicalAngles(rig);
    let selected: IAutoMovieResolvedJointAngles = principal;
    scratch.flexion = selected.flexion;
    scratch.abduction = selected.abduction;
    scratch.twist = selected.twist;
    let overshoot: number = score(scratch);

    // A principal reading inside the box is the answer, and the alternate
    // chart, three sums of these finite angles through the frame the principal
    // has just admitted, can neither fail nor improve on it: it is read only
    // where the principal overshoots.
    if (overshoot === 0)
      return { angles: selected, overshoot: boxed ? 0 : undefined };
    const alternate: IAutoMovieResolvedJointAngles = clinicalAngles(
      alternateRigJointAngles(rig, placement, handed),
    );
    for (let index: number = 0; index < 2; index++) {
      // Nonnegative ROM fault distances cannot improve an exact zero score.
      // Both clinical charts already passed their original frame admission.
      // Numeric aliases cannot improve zero and therefore need no allocation.
      if (overshoot === 0) break;
      const candidate: IAutoMovieResolvedJointAngles = align(
        index === 0 ? principal : alternate,
      );

      // An unchanged alias scores the same and cannot be strictly better.
      if (
        Object.is(candidate.flexion, selected.flexion) &&
        Object.is(candidate.abduction, selected.abduction) &&
        Object.is(candidate.twist, selected.twist)
      )
        continue;
      scratch.flexion = candidate.flexion;
      scratch.abduction = candidate.abduction;
      scratch.twist = candidate.twist;
      const next: number = score(scratch);
      if (next < overshoot) {
        selected = candidate;
        overshoot = next;
      }
    }
    return { angles: selected, overshoot: boxed ? overshoot : undefined };
  };
}
