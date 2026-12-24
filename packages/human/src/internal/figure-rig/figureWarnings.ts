import type { IAutoMovieCompilerRegistry, IAutoMovieModelProducts, IAutoMovieModelReader, IAutoMovieRigFreedom, IAutoMovieRigJoint } from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import { humanFinding } from "../model/humanFinding";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

/**
 * Name what the rig of a figure assumes and what it lacks, so that nobody takes a guess for
 * a measurement.
 */
export function figureWarnings({ joints, shares, sites }: IAutoMovieModelProducts["rig"]): readonly Finding[] {
  const { LANDMARKS, SITES, SKIN } = AutoMovieHumanRigIds;
  const strong = (joints ?? []).flatMap(strengths);
  const tabled: readonly string[] = strong.filter(({ bySpeed }) => bySpeed).map(({ name }) => name);
  const single: readonly string[] = strong.filter(({ bySpeed }) => !bySpeed).map(({ name }) => name);
  return [
    ...(sites?.some(({ id }) => id === SITES.eyes) ? [] : [warning(
      SITES.eyes, "both eyes among the measured joints",
      "The figure has no measured eyes, so its head has neither the point between them, nor an end that looks, nor eyes that turn. " +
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
      "leftShoulder, rightShoulder", "shoulder blades and collar bones that follow a raised arm",
      "The rig has no part between chest and upper arm. The whole raise happens at one ball that stays in its place, so the trunk makes up for the way that a shoulder moves in a reach.",
    ),
    warning(
      "leftLowerArm, rightLowerArm", "the measured place of the elbow by the place of the hand",
      "The elbow is assumed to stay down and back. The direction says nothing for a hand high above the shoulder.",
    ),
    warning(
      "leftUpperLeg, rightUpperLeg", "a border of a hip over flexion and side lift together",
      "The skin bounds the whole swing of a hip. The rig bounds each of its axes alone, so it lets a thigh that is bent and lifted aside swing further.",
    ),
    warning(
      "leftUpperLeg.flexion, rightUpperLeg.flexion", "how far this person raises a straight leg",
      "The range is that of a hip whose knee is bent. The muscles behind the thigh stop most people earlier when the knee is straight, and training moves that limit, so no number is assumed.",
    ),
    warning(
      "leftLowerLeg, rightLowerLeg", "the turn of a shin that comes with the bend of its knee",
      "The rig bends a knee about one fixed axis. A real shin also turns about its length by some 15 degrees over the first 90 degrees of the bend.",
    ),
    joints?.some(({ id }) => id === "jaw") ? warning(
      "jawLeft, jawRight, jawForward", "a jaw that also slides to a side and ahead",
      "The jaw of the rig opens and does no more. Its slides move the drawn face alone, so nothing that touches the mouth or the chin knows of them.",
    ) : warning(
      "jawOpen, jawLeft, jawRight, jawForward", "the hinge of the jaw and its range on this person",
      "The jaw moves as weights of the drawn face alone. The rig has no part for it, so nothing that touches the mouth or the chin knows that they have moved.",
    ),
    ...(sites?.some(({ id }) => id === SITES.chin) ? [
      warning(
        [SITES.mouth, SITES.chin, SITES.leftJaw, SITES.rightJaw].join(", "), "places on the lower face that go with the jaw",
        "These places are fast to the head. They stay where the closed mouth has them when the jaw opens.",
      ),
      warning(
        ROUNDED.join(", "), "the area in which each rounded part presses",
        "The disc of each place is as wide as its region and flat, while the body is round there. " +
        "A contact that presses on the whole disc bears on more skin than it would, and resists a tilt that the round part would follow.",
      ),
    ] : []),
    ...(shares?.length ? [warning(
      shares.map(({ id }) => id).join(", "), "a measured division of the turns of trunk and head",
      "Each of two joints takes the part that its range has in the sum of both. Nobody measured that division.",
    )] : []),
    ...(tabled.length === 0 ? [] : [warning(
      tabled.join(", "), "torques measured on the person, and at higher speeds",
      "The torques are the mean of seven active people of 18 to 25 years of the same sex, scaled by weight and height. " +
      "The last measured share holds above 120 degrees per second, at a knee 150, which is too much for a fast motion. In braking it holds above 60, at a knee 75.",
    )]),
    ...(single.length === 0 ? [] : [warning(
      single.join(", "), "torques measured over the angle and the speed of each joint",
      "The greatest torque of these turns is one number for every angle and speed. " +
      "Both shoulder adductions, elbow stretches and wrist extensions were measured in motion, the others in a held position.",
    )]),
  ];
}

/** Regions whose part curves away inside of their own disc. */
const ROUNDED: readonly (keyof typeof AutoMovieHumanRigIds.SITES)[] = [
  "crown", "forehead", "face", "noseBridge", "nose", "chin", "headBack", "throat", "nape",
  ...(["left", "right"] as const).flatMap((side) => ([
    "Jaw", "Cheek", "Temple", "Ear", "Neck", "Ribs", "Hip", "ShoulderTop", "UpperArmOuter", "Elbow", "Forearm", "Wrist",
    "ThumbPad", "IndexPad", "MiddlePad", "RingPad", "LittlePad", "ThighFront", "ThighOuter", "ThighInner", "Knee", "Shin", "Calf",
  ] as const).map((part) => `${side}${part}` as const)),
];

/** The turns of a joint whose strength is known, and whether it depends on the speed. */
function strengths({ id, motion }: IAutoMovieRigJoint): readonly { readonly name: string; readonly bySpeed: boolean }[] {
  const turns: readonly (IAutoMovieRigFreedom & { readonly id: string })[] = motion.type === "axes"
    ? motion.axes : [{ ...motion.x, id: "x" }, { ...motion.y, id: "y" }, { ...motion.twist, id: "twist" }];
  return turns.flatMap(({ id: axis, strength }) => strength ? [{ name: `${id}.${axis}`, bySpeed: strength.raising.bySpeed !== undefined }] : []);
}

function warning(value: string, expected: string, reason: string): Finding {
  return { ...humanFinding("human.rig", "unsupported", [], expected, reason, value), severity: "warning" };
}
