import { HUMAN_EYE_LIMIT } from "../eye-rig/HUMAN_EYE_LIMIT";
import { ANKLE_DORSIFLEXION } from "./ANKLE_DORSIFLEXION";
import { END_JOINT } from "./END_JOINT";
import { HIP_FLEXED_ABDUCTION } from "./HIP_FLEXED_ABDUCTION";
import { HIP_FLEXED_EXTERNAL_ROTATION } from "./HIP_FLEXED_EXTERNAL_ROTATION";
import { HUMANOID_JOINT_AXES } from "./HUMANOID_JOINT_AXES";
import type { IHumanJointLimits } from "./IHumanJointLimits";
import { KNUCKLE } from "./KNUCKLE";
import { MIDDLE_JOINT } from "./MIDDLE_JOINT";
import { SHIN } from "./SHIN";
import { THUMB_BASE } from "./THUMB_BASE";
import { THUMB_END } from "./THUMB_END";
import { THUMB_MIDDLE } from "./THUMB_MIDDLE";
import { ballConstraint } from "./ballConstraint";
import { constraint } from "./constraint";
import { measureShoulderBorder } from "./measureShoulderBorder";
import { range } from "./range";
import { stateGate } from "./stateGate";

const UPPER_ARM: IHumanJointLimits = ballConstraint(
  range(-60, 180),
  range(-30, 180),
  range(-90, 90),
  180,
  range(-110, 135),
);

/** How far each arm swings. Both share their clinical axes. */
const SHOULDER_BORDER: ReturnType<typeof measureShoulderBorder> =
  measureShoulderBorder(HUMANOID_JOINT_AXES.leftUpperArm!);

/**
 * The girdle of a shoulder from where it hangs, whether the arm takes it along or not: 45 up and 10
 * down, as a textbook of kinesiology states for the joint at the breastbone.
 *
 * ASSUMED: 15 ahead and 15 back. Others state some 35 for the whole way, without its middle, so it
 * is probably too little.
 *
 * @reference Neumann, "Kinesiology of the Musculoskeletal System", 2010, as cited by
 *   https://physio-pedia.com/Sternoclavicular_Joint. The book was not read.
 */
const GIRDLE: IHumanJointLimits = constraint(
  range(-15, 15),
  range(-10, 45),
  null,
);

/**
 * Default anatomical range of motion of the normalized humanoid, in degrees.
 *
 * Approximate clinical goniometry norms, under the sign convention of
 * `IHumanJointLimits`. Both sides share one table, and `HUMANOID_REST_FRAMES`
 * maps each value onto its side. A missing bone has no limits. A `null` axis is
 * locked at zero clinical degrees.
 *
 * The swing caps of the balls use the AAOS maxima in one plane: shoulder 180 and
 * hip 120. The cap of the hip acts. That of the shoulder cannot, since an arm
 * straight overhead must stay legal.
 *
 * The shoulders are held by swing and twist, measured from the T-pose, so their
 * clinical `twist` interval is a reading only. Their twist interval [-110, 135]
 * is provisional: it admits a hand behind the head (128) and behind the back
 * (-104), where the anatomical limit varies with swing (Codman's paradox). The
 * hips keep the three angles, since no single twist interval holds their admitted
 * turns (-106 to 91).
 *
 * The turns of the trunk and the neck are one side each, read from the abstracts
 * of the studies.
 *
 * - `chest`: 24.9 +/- 4.9 degrees between the first thoracic and the first lumbar
 *   level, the mean and two deviations: 35.
 * - `spine`: the lumbar levels turn 1.2 to 1.7 each, five of them 6 to 8.5: 10.
 * - `upperChest`: 10, an estimate. No study divides the chest at this joint, and
 *   `HUMAN_JOINT_SUM_LIMITS` holds the three together to 45.
 * - `head`: from the skull to the second cervical vertebra, 1.7 and 36.2 +/- 4.5,
 *   the means and two deviations of the greater one: 47.
 * - `neck`: what the means of `head` leave of a whole turn of 69.5: 32. Of it 18.4
 *   were measured down to the first thoracic vertebra, and the rest lies below.
 *
 * @reference Fujimori et al. 2012, "Kinematics of the thoracic spine in trunk
 *   rotation", Spine 37(21):E1318. Fujii et al. 2007, "Kinematics of the lumbar
 *   spine in trunk rotation", Eur Spine J 16(11):1867-1874. Ishii et al. 2004,
 *   "Kinematics of the upper cervical spine in rotation", Spine 29(7):E139-E144,
 *   and "Kinematics of the subaxial cervical spine in rotation", Spine
 *   29(24):2826-2831.
 */
export const HUMAN_JOINT_LIMITS: Partial<
  Record<string, IHumanJointLimits>
> = {
  // ── spine / head ──
  spine: constraint(
    range(-30, 80),
    range(-35, 35),
    range(-10, 10),
  ),
  chest: constraint(
    range(-20, 40),
    range(-25, 25),
    range(-35, 35),
  ),
  upperChest: constraint(
    range(-15, 30),
    range(-20, 20),
    range(-10, 10),
  ),
  neck: constraint(
    range(-50, 45),
    range(-40, 40),
    range(-32, 32),
  ),
  head: constraint(
    range(-50, 45),
    range(-40, 40),
    range(-47, 47),
  ),
  // The jaw and eyes have no `HUMANOID_JOINT_AXES` entry, so they read the
  // default basis: flexion about X (jaw opening, gaze down), twist about Y (a
  // sideways jaw shift, a horizontal gaze) and abduction about Z, a roll
  // neither performs.
  jaw: constraint(
    range(0, 35),
    null,
    range(-10, 10),
  ),
  leftEye: constraint(
    range(-HUMAN_EYE_LIMIT.up, HUMAN_EYE_LIMIT.down),
    null,
    range(-HUMAN_EYE_LIMIT.inner, HUMAN_EYE_LIMIT.outer),
  ),
  rightEye: constraint(
    range(-HUMAN_EYE_LIMIT.up, HUMAN_EYE_LIMIT.down),
    null,
    range(-HUMAN_EYE_LIMIT.outer, HUMAN_EYE_LIMIT.inner),
  ),

  // ── arms ──
  leftShoulder: GIRDLE,
  rightShoulder: GIRDLE,
  leftUpperArm: stateGate(
    "leftUpperArm",
    UPPER_ARM,
    SHOULDER_BORDER.left,
  ),
  rightUpperArm: stateGate(
    "rightUpperArm",
    UPPER_ARM,
    SHOULDER_BORDER.right,
  ),
  leftLowerArm: constraint(
    range(0, 150),
    null,
    range(-90, 90),
  ),
  rightLowerArm: constraint(
    range(0, 150),
    null,
    range(-90, 90),
  ),
  leftHand: constraint(
    range(-80, 70),
    range(-30, 20),
    null,
  ),
  rightHand: constraint(
    range(-80, 70),
    range(-30, 20),
    null,
  ),

  // ── legs ──
  leftUpperLeg: {
    ...ballConstraint(
      range(-30, 120),
      range(-30, 45),
      range(-45, 45),
      120,
    ),
    abductionFlexed: HIP_FLEXED_ABDUCTION,
    twistFlexed: HIP_FLEXED_EXTERNAL_ROTATION,
  },
  rightUpperLeg: {
    ...ballConstraint(
      range(-30, 120),
      range(-30, 45),
      range(-45, 45),
      120,
    ),
    abductionFlexed: HIP_FLEXED_ABDUCTION,
    twistFlexed: HIP_FLEXED_EXTERNAL_ROTATION,
  },
  leftLowerLeg: SHIN,
  rightLowerLeg: SHIN,
  // A foot's dorsiflexion reaches its loaded limit: a bearing foot is taken
  // that far by the body's weight (`AutoMovieHumanAnkleDorsiflexion`).
  leftFoot: constraint(
    range(-50, ANKLE_DORSIFLEXION.loaded),
    range(-25, 25),
    null,
  ),
  rightFoot: constraint(
    range(-50, ANKLE_DORSIFLEXION.loaded),
    range(-25, 25),
    null,
  ),
  leftToes: constraint(
    range(-40, 80),
    null,
    null,
  ),
  rightToes: constraint(
    range(-40, 80),
    null,
    null,
  ),

  // ── fingers ──
  leftThumbMetacarpal: stateGate("leftThumbMetacarpal", THUMB_BASE),
  leftThumbProximal: THUMB_MIDDLE,
  leftThumbDistal: THUMB_END,
  leftIndexProximal: KNUCKLE,
  leftIndexIntermediate: MIDDLE_JOINT,
  leftIndexDistal: END_JOINT,
  leftMiddleProximal: KNUCKLE,
  leftMiddleIntermediate: MIDDLE_JOINT,
  leftMiddleDistal: END_JOINT,
  leftRingProximal: KNUCKLE,
  leftRingIntermediate: MIDDLE_JOINT,
  leftRingDistal: END_JOINT,
  leftLittleProximal: KNUCKLE,
  leftLittleIntermediate: MIDDLE_JOINT,
  leftLittleDistal: END_JOINT,
  rightThumbMetacarpal: stateGate("rightThumbMetacarpal", THUMB_BASE),
  rightThumbProximal: THUMB_MIDDLE,
  rightThumbDistal: THUMB_END,
  rightIndexProximal: KNUCKLE,
  rightIndexIntermediate: MIDDLE_JOINT,
  rightIndexDistal: END_JOINT,
  rightMiddleProximal: KNUCKLE,
  rightMiddleIntermediate: MIDDLE_JOINT,
  rightMiddleDistal: END_JOINT,
  rightRingProximal: KNUCKLE,
  rightRingIntermediate: MIDDLE_JOINT,
  rightRingDistal: END_JOINT,
  rightLittleProximal: KNUCKLE,
  rightLittleIntermediate: MIDDLE_JOINT,
  rightLittleDistal: END_JOINT,
};
