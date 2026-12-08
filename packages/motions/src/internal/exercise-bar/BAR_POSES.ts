import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { GET_UP_POSES } from "../floor-support/recovery/GET_UP_POSES";

/** Arms straight overhead, the shoulders a little open to a wide grip. */
const OVERHEAD: IAutoMovieMotionHumanLieDown.IPose["joints"] = {
  leftUpperArm: [170, 20, 0],
  rightUpperArm: [170, 20, 0],
  leftLowerArm: [5, 0, 0],
  rightLowerArm: [5, 0, 0],
};

/** Knees bent behind the body, so the shins clear the floor below a bar. */
const TUCKED: IAutoMovieMotionHumanLieDown.IPose["joints"] = {
  leftUpperLeg: [15, 0, 0],
  rightUpperLeg: [15, 0, 0],
  leftLowerLeg: [80, 0, 0],
  rightLowerLeg: [80, 0, 0],
};

/** Thighs brought up level, the knees bent square. */
const KNEES_UP: IAutoMovieMotionHumanLieDown.IPose["joints"] = {
  leftUpperLeg: [95, 0, 0],
  rightUpperLeg: [95, 0, 0],
  leftLowerLeg: [90, 0, 0],
  rightLowerLeg: [90, 0, 0],
};

/** Straight arms pressing down beside the hips on two parallel bars. */
const SUPPORTED: IAutoMovieMotionHumanLieDown.IPose["joints"] = {
  leftUpperArm: [-5, 10, 0],
  rightUpperArm: [-5, 10, 0],
  leftLowerArm: [5, 0, 0],
  rightLowerArm: [5, 0, 0],
};

/**
 * The postures of the bar exercises (provisional angles, after the pull-up,
 * chin-up, hanging knee raise and dip of NSCA's Essentials of Strength
 * Training and Conditioning, 4th ed.).
 *
 * - `reach`: standing under a bar on the toes, heels raised, with both arms
 *   up to it, as a bar above a standing reach is taken.
 * - `hang`: the dead hang, arms straight, knees bent clear of the floor.
 * - `pullTop`: a pull-up's top, the elbows out to the sides and bent past a
 *   right angle, the chin at the bar; the upper arms turned a quarter outward
 *   so that the bent forearms rise under the bar rather than swing forward
 *   of it.
 * - `chinTop`: a chin-up's top, the elbows down in front of the ribs.
 * - `hangKnees`: the hang with the thighs raised level.
 * - `press`: standing between parallel bars with the palms on them.
 * - `support`: straight-arm support on parallel bars, knees bent.
 * - `dip`: a dip's bottom, the trunk leaning forward and the elbows square.
 * - `supportKnees`: the support with the thighs raised level.
 * - `stood`: standing upright, the get-up route's own end.
 */
export const BAR_POSES: Readonly<
  Record<
    | "reach"
    | "hang"
    | "pullTop"
    | "chinTop"
    | "hangKnees"
    | "press"
    | "support"
    | "dip"
    | "supportKnees"
    | "stood",
    IAutoMovieMotionHumanLieDown.IPose
  >
> = {
  reach: {
    pitch: 0,
    roll: 0,
    joints: {
      ...OVERHEAD,
      leftFoot: [-40, 0, 0],
      rightFoot: [-40, 0, 0],
      leftToes: [60, 0, 0],
      rightToes: [60, 0, 0],
    },
  },
  hang: { pitch: 0, roll: 0, joints: { ...OVERHEAD, ...TUCKED } },
  pullTop: {
    pitch: 0,
    roll: 0,
    joints: {
      ...TUCKED,
      leftUpperArm: [0, 75, 90],
      rightUpperArm: [0, 75, 90],
      leftLowerArm: [105, 0, 0],
      rightLowerArm: [105, 0, 0],
    },
  },
  chinTop: {
    pitch: 0,
    roll: 0,
    joints: {
      ...TUCKED,
      leftUpperArm: [20, 15, 0],
      rightUpperArm: [20, 15, 0],
      leftLowerArm: [140, 0, 0],
      rightLowerArm: [140, 0, 0],
    },
  },
  hangKnees: { pitch: 0, roll: 0, joints: { ...OVERHEAD, ...KNEES_UP } },
  press: {
    pitch: 0,
    roll: 0,
    joints: {
      leftUpperArm: [10, 15, 0],
      rightUpperArm: [10, 15, 0],
      leftLowerArm: [60, 0, 0],
      rightLowerArm: [60, 0, 0],
    },
  },
  support: { pitch: 5, roll: 0, joints: { ...SUPPORTED, ...TUCKED } },
  dip: {
    pitch: 25,
    roll: 0,
    joints: {
      ...TUCKED,
      leftUpperArm: [-50, 15, 0],
      rightUpperArm: [-50, 15, 0],
      leftLowerArm: [90, 0, 0],
      rightLowerArm: [90, 0, 0],
    },
  },
  supportKnees: { pitch: 5, roll: 0, joints: { ...SUPPORTED, ...KNEES_UP } },
  stood: GET_UP_POSES.stood,
};
