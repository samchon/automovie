import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { GET_UP_POSES } from "../floor-support/recovery/GET_UP_POSES";
import { LIE_DOWN_POSES } from "../floor-support/recovery/LIE_DOWN_POSES";
import { FLAT } from "./FLAT";
import { LEVEL_BASE } from "./LEVEL_BASE";
import { HOOK } from "./HOOK";
import { V_SIT } from "./V_SIT";
import { QUADRUPED } from "./QUADRUPED";
import { bicycle } from "./bicycle";
import { birdDog } from "./birdDog";

/**
 * The floor postures of the mat exercises that no outcome states (provisional
 * angles, after the exercise figures of ACSM's Guidelines for Exercise
 * Testing and Prescription, 11th ed.).
 *
 * - `hook`, lying on the back with the knees bent and the soles flat;
 *   `curled`, a crunch's top, the shoulders curled off the floor; `sitUp`,
 *   a sit-up's top, the trunk up toward the knees; `long`, lying on the back
 *   with the legs straight; `legsUp`, the legs raised square to the floor;
 *   `bridged`, the hips lifted off the floor in line with the thighs.
 * - `vSit` and `twistLeft`/`twistRight`, a Russian twist's seat and its
 *   turns; `bicycleLeft`/`bicycleRight`, a bicycle crunch's keys by the knee
 *   drawn in.
 * - `quadruped`, on hands and knees; `birdDogLeft`/`birdDogRight`, the bird
 *   dog by the arm reached ahead.
 * - `seated`, sitting on the floor propped on the hands; `stood`, standing.
 */
export const MAT_POSES = {
  seated: {
    ...LIE_DOWN_POSES.sit,
    joints: { ...LEVEL_BASE, ...LIE_DOWN_POSES.sit.joints, ...FLAT },
  },
  hook: HOOK,
  curled: {
    ...HOOK,
    joints: {
      ...HOOK.joints,
      spine: [25, 0, 0],
      chest: [20, 0, 0],
      neck: [25, 0, 0],
      leftUpperArm: [45, 10, 0],
      rightUpperArm: [45, 10, 0],
      leftLowerArm: [5, 0, 0],
      rightLowerArm: [5, 0, 0],
    },
  },
  sitUp: {
    pitch: -20,
    roll: 0,
    joints: {
      ...HOOK.joints,
      // Bring the trunk upright over the pelvis, still tilted back on the mat.
      spine: [20, 0, 0],
      leftUpperLeg: [115, 5, 0],
      rightUpperLeg: [115, 5, 0],
      leftUpperArm: [60, 10, 0],
      rightUpperArm: [60, 10, 0],
      leftLowerArm: [5, 0, 0],
      rightLowerArm: [5, 0, 0],
    },
  },
  long: LIE_DOWN_POSES.supine,
  legsUp: {
    ...LIE_DOWN_POSES.supine,
    joints: {
      ...LIE_DOWN_POSES.supine.joints,
      leftUpperLeg: [90, 5, 0],
      rightUpperLeg: [90, 5, 0],
      leftLowerLeg: [5, 0, 0],
      rightLowerLeg: [5, 0, 0],
    },
  },
  bridged: {
    ...HOOK,
    // Rise from the shoulders toward the knees, 20 degrees past supine.
    pitch: -110,
    joints: {
      ...HOOK.joints,
      leftUpperLeg: [0, 5, 0],
      rightUpperLeg: [0, 5, 0],
    },
  },
  vSit: V_SIT,
  twistLeft: {
    ...V_SIT,
    joints: { ...V_SIT.joints, spine: [0, 0, 25], chest: [0, 0, 20] },
  },
  twistRight: {
    ...V_SIT,
    joints: { ...V_SIT.joints, spine: [0, 0, -25], chest: [0, 0, -20] },
  },
  bicycleLeft: bicycle("left"),
  bicycleRight: bicycle("right"),
  quadruped: QUADRUPED,
  birdDogLeft: birdDog("left"),
  birdDogRight: birdDog("right"),
  stood: {
    ...GET_UP_POSES.stood,
    joints: { ...LEVEL_BASE, ...GET_UP_POSES.stood.joints },
  },
} satisfies Readonly<Record<string, IAutoMovieMotionHumanLieDown.IPose>>;
