import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieFlexedAbduction,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

import { AutoMovieEngineAnkleDorsiflexion } from "../../rom/AutoMovieEngineAnkleDorsiflexion";

/** Keep anatomical interval endpoints in their authored order. */
function range(min: number, max: number): IAutoMovieAngleRange {
  return {
    min,
    max,
  };
}

/** Collect the clinical axis limits of an anatomical joint. */
function constraint(
  flexion: IAutoMovieAngleRange | null,
  abduction: IAutoMovieAngleRange | null,
  twist: IAutoMovieAngleRange | null,
): IAutoMovieJointConstraint {
  return { flexion, abduction, twist };
}

/** Extend the clinical intervals with optional rest-relative swing and twist limits. */
function ballConstraint(
  flexion: IAutoMovieAngleRange | null,
  abduction: IAutoMovieAngleRange | null,
  twist: IAutoMovieAngleRange | null,
  swingDeg: number,
  turn?: IAutoMovieAngleRange,
  reach?: number,
): IAutoMovieJointConstraint {
  return {
    flexion,
    abduction,
    twist,
    swingDeg,
    ...(turn === undefined
      ? {}
      : {
          swingTwist: {
            twist: turn,
            ...(reach === undefined ? {} : { reach }),
          },
        }),
  };
}

/**
 * A finger's metacarpophalangeal joint (the knuckle): flexion 90 and
 * hyperextension 45, abduction 30 to either side, no axial turn. The upper
 * values of the active norms in McGraw-Hill's goniometry table (Prentice,
 * "Rehabilitation Techniques for Sports Medicine and Athletic Training", ch. 8:
 * MCP flexion 85-90, extension 30-45, abduction 20-30); the adduction toward
 * the middle finger mirrors the abduction, provisional (no located source
 * tabulates it apart). A two-freedom joint with no third freedom to read twice,
 * so its box of flexion and abduction is its own coordinate range and needs no
 * swing-twist gate.
 */
const KNUCKLE = constraint(range(-45, 90), range(-30, 30), null);

/**
 * A hip's abduction ceiling flexed: 45 degrees with the hip straight (the
 * `abduction` interval's own) rising to 60 with the hip flexed 90, the upper
 * AAOS 1965 norm for abduction with the hip and knee flexed 90 (45-60), as
 * Cejudo, Sainz de Baranda, Santonja and Ayala tabulate it (2016, SporTK
 * 5(1):35-46, Table 1); flexion slackens the ligaments that stop a straight
 * hip's abduction (Kapandji, as they cite).
 */
const HIP_FLEXED_ABDUCTION: IAutoMovieFlexedAbduction = {
  flexion: 90,
  max: 60,
};

/**
 * A finger's proximal interphalangeal joint: a hinge, flexion 0 to 115 (the
 * same table's 100-115).
 */
const MIDDLE_JOINT = constraint(range(0, 115), null, null);

/**
 * A finger's distal interphalangeal joint: a hinge, flexion 90 and
 * hyperextension 20 (the same table's 80-90 and 20; AAOS 90 as relayed).
 */
const END_JOINT = constraint(range(-20, 90), null, null);

/**
 * The thumb's carpometacarpal joint, a saddle, gated by swing and twist.
 * Cooney, Lucca, Chao and Linscheid 1981 (J Bone Joint Surg Am 63:1371-1381)
 * measured total arcs of 53 degrees of flexion-extension, 42 of
 * abduction-adduction and 17 of axial rotation on biplane radiographs of 19
 * subjects. The rig reads the thumb on the hand's basis (`AutoMovieEngineHumanoidJointAxes`,
 * "as an approximation"), so its flexion, about the axis across the hand, moves
 * the thumb out of the palm's plane toward the palm: anatomical palmar
 * abduction, the 42-degree arc, from the rest (0) to 42. The rig's rest thumb
 * does not lie in the palm's plane: its neutral stops where its skin clears the
 * hand's (`AutoMovieHumanNeutralThumbCmc`), which leaves its tip about 20
 * degrees palmar of the knuckles' plane, so a palm laid flat on a floor would
 * sink the thumb. The joint's retroposition, the thumb carried back behind the
 * palm's plane (25 to 38 degrees, 31 ± 4, in 100 asymptomatic adults: Barakat,
 * Field and Taylor 2013, Hand 8(2):179-182), is admitted to -25, the low end of
 * that normal range, which brings the thumb into the palm's plane and some way
 * past it. Its abduction, about the palm's normal, swings the thumb within the
 * palm's plane: anatomical flexion-extension, the 53-degree arc, split evenly
 * about the rest (provisional: the rest's place in Cooney's arc is not stated).
 * Its twist, about the metacarpal's own axis, is the joint's pronation, which
 * carries the thumb's pad round to face the fingers in opposition. Cooney's
 * 17 degrees of axial rotation are too little for that: within them no
 * body's thumb tip reaches the pad of an index flexed 60, 70 and 40 degrees,
 * though the pad lies well within the thumb's length, and the tip stops at
 * the ends of both the twist and the in-plane swing. A three-dimensional CT
 * study of the first metacarpal on
 * the trapezium in active motion measured 57 degrees of pronation-supination
 * (with 44 of radial and 48 of palmar abduction-adduction; "Motion Analysis
 * of the Trapeziometacarpal Joint Using Three-dimensional Computed
 * Tomography", J Hand Surg Asian Pac Vol 2016, doi:10.1142/S2424835516500120,
 * as the publisher's excerpt relays). The twist takes that arc, split evenly about the
 * rest (provisional, as above).
 */
const THUMB_BASE: IAutoMovieJointConstraint = {
  flexion: range(-25, 42),
  abduction: range(-26.5, 26.5),
  twist: range(-28.5, 28.5),
  swingTwist: { twist: range(-28.5, 28.5) },
};

/**
 * The thumb's metacarpophalangeal joint: flexion 0 to 55 (the same goniometry
 * table's 50-55); its small abduction has no located norm, so it stays
 * immobile.
 */
const THUMB_MIDDLE = constraint(range(0, 55), null, null);

/**
 * The thumb's interphalangeal joint: flexion 90 and hyperextension 5 (the same
 * table's 85-90 and 0-5).
 */
const THUMB_END = constraint(range(-5, 90), null, null);

/**
 * The farthest a shoulder's arm points from the T-pose, degrees, which keeps
 * the rest direction's antipode (the arm pointing through the chest, where the
 * twist has no value) outside the range. Provisional, with a known defect: one
 * radius on every great circle is a generalisation the anatomy does not have.
 * The shoulder's directional limit is a measured cone that varies with the
 * plane of elevation (Engin and Chen 1986, J Biomech Eng 108:215), not reached;
 * the figure is horizontal adduction from 90 degrees of abduction, 130 in
 * Physiotutors' active range of motion norms (IDEA gives 140; Norkin and White
 * tabulate none), and applied elsewhere it clamps a hand wiping the mouth,
 * which reaches 131, and an elbow brought to the midline ahead of the chest
 * (half the shoulder breadth across: 135 degrees for an upper arm of 0.226 m on
 * a half breadth of 0.153 m). That figure is the clinical angle only on the
 * horizontal great circle: the test starts at the T-pose and turns the arm in
 * the horizontal plane, so its angle is this swing there and no other circle
 * has a stated norm. The arm planner's variables are the swing-twist chart this
 * radius scales, so the figure is not changed for one place: a wider one
 * changes every arm trajectory's chart.
 */
const REACH: number = 130;

/** Baseline clinical joint limits of the canonical humanoid. */
export const DEFAULT_HUMANOID_ROM: Partial<
  Record<AutoMovieHumanoidBone, IAutoMovieJointConstraint>
> = {
  // ── spine / head ──
  spine: constraint(
    range(-30, 80),
    range(-35, 35),
    range(-45, 45),
  ),
  chest: constraint(
    range(-20, 40),
    range(-25, 25),
    range(-35, 35),
  ),
  upperChest: constraint(
    range(-15, 30),
    range(-20, 20),
    range(-30, 30),
  ),
  neck: constraint(
    range(-50, 45),
    range(-40, 40),
    range(-70, 70),
  ),
  head: constraint(
    range(-50, 45),
    range(-40, 40),
    range(-70, 70),
  ),
  // The jaw and eyes have no `AutoMovieEngineHumanoidJointAxes` entry, so they read the
  // default basis: flexion about X (jaw opening, gaze down), twist about Y (a
  // sideways jaw shift, a horizontal gaze) and abduction about Z, a roll
  // neither performs.
  jaw: constraint(
    range(0, 35),
    null,
    range(-10, 10),
  ),
  leftEye: constraint(
    range(-30, 30),
    null,
    range(-45, 45),
  ),
  rightEye: constraint(
    range(-30, 30),
    null,
    range(-45, 45),
  ),

  // ── arms ──
  leftShoulder: constraint(
    range(-15, 30),
    range(-30, 30),
    null,
  ),
  rightShoulder: constraint(
    range(-15, 30),
    range(-30, 30),
    null,
  ),
  leftUpperArm: ballConstraint(
    range(-60, 180),
    range(-30, 180),
    range(-90, 90),
    180,
    range(-110, 135),
    REACH,
  ),
  rightUpperArm: ballConstraint(
    range(-60, 180),
    range(-30, 180),
    range(-90, 90),
    180,
    range(-110, 135),
    REACH,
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
  },
  rightUpperLeg: {
    ...ballConstraint(
      range(-30, 120),
      range(-30, 45),
      range(-45, 45),
      120,
    ),
    abductionFlexed: HIP_FLEXED_ABDUCTION,
  },
  leftLowerLeg: constraint(
    range(0, 150),
    null,
    null,
  ),
  rightLowerLeg: constraint(
    range(0, 150),
    null,
    null,
  ),
  // A foot's dorsiflexion reaches its loaded limit: a bearing foot is taken
  // that far by the body's weight (`AutoMovieEngineAnkleDorsiflexion`).
  leftFoot: constraint(
    range(-50, AutoMovieEngineAnkleDorsiflexion.loaded),
    range(-25, 25),
    null,
  ),
  rightFoot: constraint(
    range(-50, AutoMovieEngineAnkleDorsiflexion.loaded),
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
  leftThumbMetacarpal: THUMB_BASE,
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
  rightThumbMetacarpal: THUMB_BASE,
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
