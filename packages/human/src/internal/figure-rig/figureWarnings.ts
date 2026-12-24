import type { IAutoMovieCompilerRegistry, IAutoMovieModelProducts, IAutoMovieModelReader, IAutoMovieRigJoint } from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import { humanFinding } from "../model/humanFinding";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

/**
 * Name what the rig of a figure assumes and what it lacks, so that nobody takes a guess for
 * a measurement.
 */
export function figureWarnings({ joints, shares, sites }: IAutoMovieModelProducts["rig"]): readonly Finding[] {
  const { LANDMARKS, SITES, SKIN } =AutoMovieHumanRigIds;
  const strong: readonly string[] = (joints ?? []).filter(hasStrength).map(({ id }) => id);
  return [
    ...(sites?.some(({ id }) => id === SITES.eyes) ? [] : [warning(
      SITES.eyes, "both eyes among the measured joints",
      "The figure has no measured eyes, so its head has neither the point between them nor an end that looks. " +
      "Its keypoint pictures place the eyes by the proportions of one other head.",
    )]),
    warning(
      LANDMARKS.body, "a nose and ears measured on the person",
      "The keypoint pictures place nose and ears by the proportions of one other head, in distances between the eyes.",
    ),
    warning(
      LANDMARKS.wholeBody, "the points 40 to 90 of the inner face on the drawn skin",
      "The rig has no skin, so this keypoint picture shows no lips, no brows and no outline of eyes and nose.",
    ),
    warning(
      SKIN, "a coefficient of friction measured on the sole and on each other surface that touches",
      "One coefficient stands for all skin. It was measured on sliding palms against five materials, and the sole is assumed to hold alike.",
    ),
    warning(
      "leftUpperArm, rightUpperArm", "the measured border of the directions of an upper arm",
      "The rig bounds the shoulder by the ranges of its single axes and assumes an ellipse between them. " +
      "The skin has a measured border. The two differ between the axes, and an arm that hangs may go 30 degrees inward here and 3.25 there.",
    ),
    warning(
      "leftLowerArm, rightLowerArm", "the measured place of the elbow by the place of the hand",
      "The elbow is assumed to stay down and back. The direction says nothing for a hand high above the shoulder.",
    ),
    warning(
      "leftUpperLeg, rightUpperLeg", "a border of a hip over flexion and side lift together",
      "The skin bounds the whole swing of a hip. The rig bounds each of its axes alone, so it lets a thigh that is bent and lifted aside swing further.",
    ),
    ...(shares?.length ? [warning(
      shares.map(({ id }) => id).join(", "), "a measured division of the turns of trunk and head",
      "Each of two joints takes the part that its range has in the sum of both. Nobody measured that division.",
    )] : []),
    ...(strong.length === 0 ? [] : [warning(
      strong.join(", "), "torques measured over the angle and the speed of each joint",
      "The greatest torque of these joints is one number for every angle and speed. Some were measured in a held position and others in motion.",
    )]),
  ];
}

function hasStrength({ motion }: IAutoMovieRigJoint): boolean {
  return (motion.type === "axes" ? motion.axes : [motion.x, motion.y, motion.twist])
    .some(({ strength }) => strength !== undefined);
}

function warning(value: string, expected: string, reason: string): Finding {
  return { ...humanFinding("human.rig", "unsupported", [], expected, reason, value), severity: "warning" };
}
