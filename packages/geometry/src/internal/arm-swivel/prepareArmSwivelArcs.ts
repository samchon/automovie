import type {
  IAutoMovieQuaternion,
  IAutoMovieSwivelArcs,
} from "@automovie/interface";

import { prepareDecomposeJointRotation } from "../pose-resolution/prepareDecomposeJointRotation";
import { inverse, multiply } from "../rotation/quaternion";
import { complementArcs } from "../swivel-arcs/complementArcs";
import { unionArcs } from "../swivel-arcs/unionArcs";
import type { ArmSwivelArcs } from "./ArmSwivelArcs";
import type { IArmSwivelKey } from "./IArmSwivelKey";
import type { IArmSwivelLimit } from "./IArmSwivelLimit";
import type { IArmSwivelProps } from "./IArmSwivelProps";
import type { ISweptJoint } from "./ISweptJoint";
import { prepareCarriedWrist } from "./prepareCarriedWrist";
import { prepareJointLimits } from "./prepareJointLimits";
import { prepareSweptJoint } from "./prepareSweptJoint";
import { prepareTurnedRotation } from "./prepareTurnedRotation";
import { sweepJoint } from "./sweepJoint";

/**
 * Prepare the swivels of an arm at which every joint stays within its range.
 *
 * With the wrist held, the elbow keeps one circle about the line from the
 * shoulder, so an arm of seven freedoms has the swivel left. Every joint
 * angle's sine, cosine or direction is a sinusoid of it (Tolani, Goswami and
 * Badler 2000, sections 3.2.3 and 3.2.4; Shimizu, Kakuya, Yoon, Kitagaki and
 * Kosuge 2008). The operation solves for every swivel where one limit's excess
 * equals `ROM_TOLERANCE`, then reads the joint once between two of them with
 * the scan that a fitted pose is refused by. An extra root therefore costs one
 * reading and never changes the answer.
 */
export function prepareArmSwivelArcs(
  props: IArmSwivelProps,
): (key: IArmSwivelKey) => ArmSwivelArcs {
  const { upper, lower, hand, carry } = props;
  const undo: IAutoMovieQuaternion[] = [upper, lower, hand].map((joint) =>
    inverse(joint.rest),
  );
  const shoulder = prepareSweptJoint(upper);
  const elbow = prepareJointLimits(lower);
  const bend = prepareDecomposeJointRotation(lower.axes, lower.frame, {
    bone: lower.bone,
    constraint: lower.constraint,
  });
  const wrist = prepareSweptJoint(hand);
  const carried = carry === null
    ? null
    : prepareCarriedWrist(lower, hand, carry);
  return (key): ArmSwivelArcs => {
    const forearm: IAutoMovieQuaternion = multiply(
      multiply(undo[1]!, inverse(key.upper)),
      key.lower,
    );
    const angles = bend(forearm);
    const twisted: boolean = key.hand !== null && carried !== null;

    // The elbow's own rotation is the same at every swivel.
    const fixed: IArmSwivelLimit[] = elbow
      .exceeded(angles, forearm)
      .filter((limit) => !twisted || limit.axis !== "twist");
    if (fixed.length !== 0) return { type: "fixed", limits: fixed };

    const joints: ISweptJoint[] = [
      shoulder(
        prepareTurnedRotation(
          multiply(undo[0]!, inverse(key.parent)),
          key.axis,
          key.upper,
        ),
      ),
    ];
    if (key.hand !== null) {
      // The held hand turns back in the forearm that swivels.
      const rotation = prepareTurnedRotation(
        multiply(undo[2]!, inverse(key.lower)),
        { x: -key.axis.x, y: -key.axis.y, z: -key.axis.z },
        key.hand,
      );
      if (carried !== null) joints.push(...carried(angles, rotation));
      else joints.push(wrist(rotation));
    }
    const swept = joints.map(sweepJoint);
    const refused = swept.flatMap((part) => part.refused);
    const undecided = swept.flatMap((part) => part.undecided);
    if (refused.length === 0 && undecided.length === 0)
      return { type: "feasible", arcs: "all", refused, undecided };
    const arcs: IAutoMovieSwivelArcs.IArc[] = complementArcs(
      unionArcs([...refused, ...undecided]),
    );
    if (arcs.length !== 0)
      return { type: "feasible", arcs, refused, undecided };
    if (unionArcs(refused) !== "all")
      return { type: "undecided", refused, undecided };
    return {
      type: "empty",
      refused,
      undecided,
      witness: nearestSwivel(joints, refused),
    };
  };
}

/** Degrees past a break at which its limit is clear of rounding. */
const ROUNDING: number = 1e-9;

/** Degrees within which two excesses count as equal. */
const EQUAL: number = 1e-6;

/**
 * The candidate swivel whose greatest excess is least.
 *
 * The least one often stands where one limit just reaches its tolerance, so
 * each break is also read a rounding error to both sides, and equal excesses
 * leave the fewest limits exceeded.
 */
function nearestSwivel(
  joints: readonly ISweptJoint[],
  refused: readonly IAutoMovieSwivelArcs.IArc[],
): ArmSwivelArcs.IWitness {
  let witness: ArmSwivelArcs.IWitness | undefined;
  for (const swivel of [
    ...refused.map(({ from, to }) => (from + to) / 2),
    ...joints.flatMap((joint) => [
      ...joint.breaks.flatMap(({ from }) => [from, from - ROUNDING, from + ROUNDING]),
      ...joint.turning(),
    ]),
  ]) {
    const limits: IArmSwivelLimit[] = joints
      .flatMap((joint) => joint.read(swivel))
      .sort((a, b) => b.excessDegrees - a.excessDegrees);
    if (
      limits.length !== 0 &&
      (witness === undefined ||
        limits[0]!.excessDegrees < witness.limits[0]!.excessDegrees - EQUAL ||
        (limits[0]!.excessDegrees < witness.limits[0]!.excessDegrees + EQUAL &&
          limits.length < witness.limits.length))
    )
      witness = { swivel, limits };
  }
  return witness!;
}
