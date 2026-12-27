import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
} from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import { HUMAN_ARM_AGES } from "../joint/read-human-joint-strength/HUMAN_ARM_AGES";
import { humanLegAges } from "../joint/read-human-joint-strength/humanLegAges";
import { humanFinding } from "../model/humanFinding";

/**
 * Name what the rig of a figure assumes and what it lacks, so that nobody takes a guess for
 * a measurement.
 *
 * @param age Age of the person in completed years, where it is known.
 * @param face Whether nose and ears stand by the measures of the person's own head.
 */
export function figureWarnings(
  { joints, relations, shares, sites }: IAutoMovieModelProducts["rig"],
  age?: number,
  face: boolean = false,
): readonly Finding[] {
  const { LANDMARKS, SITES, SKIN } = AutoMovieHumanRigIds;
  const { group, measured } = humanLegAges(age);
  const strong = (joints ?? []).flatMap(strengths);
  const tabled: readonly string[] = strong.filter(({ bySpeed }) => bySpeed).map(
    ({ name }) => name,
  );
  const single: readonly string[] = strong.filter(({ bySpeed }) => !bySpeed).map(
    ({ name }) => name,
  );
  const deep = (relations ?? []).flatMap((relation) =>
    relation.type === "apart" && relation.gap < 0 ? [relation] : [],
  );
  return [
    ...(sites?.some(({ id }) => id === SITES.eyes) ? [] : [warning(
      SITES.eyes, "both eyes among the measured joints",
      "The figure has no measured eyes, so its head has neither the point between them, nor an end that looks, nor eyes that turn. " +
      "Its keypoint pictures place the eyes by the proportions of one other head.",
    )]),
    ...(face ? [] : [warning(
      LANDMARKS.body, "the measures of the person's head",
      "The keypoint pictures place nose and ears by the proportions of one other head, in distances between the eyes.",
    )]),
    warning(
      LANDMARKS.wholeBody, "the points 40 to 90 of the inner face on the drawn skin",
      "The rig has no skin, so this keypoint picture shows no lips, no brows and no outline of eyes and nose.",
    ),
    warning(
      SKIN, "the friction and the give of the sole and of each other surface that touches",
      "One material stands for all skin. Its friction was measured on sliding palms against five materials, and its give on the base of the thumb of 15 adults under a slow press. " +
      "The sole and every other place are assumed to be alike, so a thigh or a belly gives way too little.",
    ),
    joints?.some(({ id }) => id === "leftShoulder") ? warning(
      "leftShoulder, rightShoulder", "how far shoulder blades and collar bones go up, down, ahead and back on their own",
      "How far the girdle rises and falls is that of a textbook. How far it goes ahead and back is assumed and probably too little. " +
      "Nothing takes it ahead with a reach, so whoever reaches far states it. For an arm raised ahead it stands some two degrees off the drawn skin.",
    ) : warning(
      "leftShoulder, rightShoulder", "shoulder blades and collar bones that follow a raised arm",
      "The rig has no part between chest and upper arm. The whole raise happens at one ball that stays in its place, so the trunk makes up for the way that a shoulder moves in a reach.",
    ),
    warning(
      "leftLowerArm, rightLowerArm", "the measured place of the elbow by the place of the hand",
      "The elbow is assumed to stay down and back. The direction says nothing for a hand high above the shoulder.",
    ),
    ...(deep.length === 0 ? [] : [warning(
      deep.map(({ id }) => id).join(", "), "an arm that hangs beside the trunk without entering it",
      `The arm that hangs straight down at rest already lies up to ${Math.ceil(Math.max(...deep.map(({ gap }) => -gap)) * 1000)} mm deep in the trunk. ` +
      "Each of these pairs may lie as deep as it does at rest in every other pose too, and deeper is told.",
    )]),
    warning(
      "leftUpperLeg.flexion, rightUpperLeg.flexion", "how far this person raises a straight leg",
      "The range is that of a hip whose knee is bent. The muscles behind the thigh stop most people earlier when the knee is straight, and training moves that limit, so no number is assumed.",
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
    warning(
      "compression", "a skin of the chest that gives way with the breastbone",
      "The breastbone gives way on the simple figure alone. The realistic skin keeps its shape under the hands that press it, so they sink in by up to a fifth of the depth of the chest.",
    ),
    ...(shares?.length ? [warning(
      shares.map(({ id }) => id).join(", "), "a measured division of the turns of trunk and head",
      "Each of two joints takes the part that its range has in the sum of both. Nobody measured that division.",
    )] : []),
    ...(tabled.length === 0 ? [] : [warning(
      tabled.join(", "), "torques measured on the person, and at higher speeds",
      `The torques are the mean of active people of ${AGES[group]} of the same sex, scaled by weight and height. ` +
      (measured
        ? ""
        : `They are the nearest that were measured, for ${age === undefined ? "nobody stated the age of this person" : `this person is ${age}`}. `) +
      "The last measured share holds above 120 degrees per second, at a knee 150, which is too much for a fast motion. In braking it holds above 60, at a knee 75.",
    )]),
    ...(single.length === 0 ? [] : [warning(
      single.join(", "), "torques measured over the angle and the speed of each joint",
      "The greatest torque of these turns is one number for every angle and speed. " +
      "Both shoulder adductions, elbow stretches and wrist extensions were measured in motion, the others in a held position. " +
      `Those of the arms follow the age by a line over people of ${HUMAN_ARM_AGES.from} to ${HUMAN_ARM_AGES.to} years. ` +
      (age === undefined
        ? "Nobody stated the age of this person, so the mean age of the survey stands for it. "
        : age < HUMAN_ARM_AGES.from || age > HUMAN_ARM_AGES.to ? `This person is ${age}, where nobody measured it. ` : "") +
      "Those of the hips are of adults around 30 years and do not change with the age.",
    )]),
  ];
}

/** The age groups of the measured legs in words. */
const AGES: Readonly<Record<ReturnType<typeof humanLegAges>["group"], string>> = {
  from18to25: "18 to 25 years",
  from55to65: "55 to 65 years",
  over65: "more than 65 years",
};

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

/** Regions whose part curves away inside of their own disc. */
const ROUNDED: readonly (keyof typeof AutoMovieHumanRigIds.SITES)[] = [
  "crown", "forehead", "face", "noseBridge", "nose", "chin", "headBack", "throat", "nape",
  ...(["left", "right"] as const).flatMap((side) => ([
    "Jaw", "Cheek", "Temple", "Ear", "Neck", "Ribs", "Hip", "ShoulderTop", "UpperArmOuter", "UpperArmFront", "UpperArmInner", "Elbow", "Forearm", "Wrist",
    "ThumbPad", "IndexPad", "MiddlePad", "RingPad", "LittlePad", "ThighFront", "ThighOuter", "ThighInner", "Knee", "Shin", "Calf",
  ] as const).map((part) => `${side}${part}` as const)),
];

/** The turns of a joint whose strength is known, and whether it depends on the speed. */
function strengths(
  { id, motion }: IAutoMovieRigJoint,
): readonly { readonly name: string; readonly bySpeed: boolean }[] {
  const turns: readonly (IAutoMovieRigFreedom & { readonly id: string })[] = motion.type === "axes"
    ? motion.axes
    : [
        { ...motion.x, id: "x" },
        { ...motion.y, id: "y" },
        { ...motion.twist, id: "twist" },
      ];
  return turns.flatMap(({ id: axis, strength }) =>
    strength
      ? [
          {
            name: `${id}.${axis}`,
            bySpeed: strength.raising.bySpeed !== undefined,
          },
        ]
      : [],
  );
}

function warning(value: string, expected: string, reason: string): Finding {
  return {
    ...humanFinding("human.rig", "unsupported", [], expected, reason, value),
    severity: "warning",
  };
}
