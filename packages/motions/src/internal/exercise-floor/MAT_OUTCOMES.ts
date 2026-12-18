import { GET_UP_POSES } from "../floor-support/recovery/GET_UP_POSES";
import type { IMatPose } from "./IMatPose";
import { FLAT } from "./FLAT";
import { LEVEL_BASE } from "./LEVEL_BASE";
import { PLUMB } from "./PLUMB";
import { STRAIGHT } from "./STRAIGHT";
import { ELBOWS } from "./ELBOWS";
import { STRAIGHT_LEGS } from "./STRAIGHT_LEGS";
import { STRAIGHT_ARMS } from "./STRAIGHT_ARMS";
import { flared } from "./flared";
import { SQUAT } from "./SQUAT";
import { halfPlank } from "./halfPlank";
import { climber } from "./climber";
import { sidePlank } from "./sidePlank";

/**
 * The floor postures of the mat exercises that their outcomes state, so the
 * trunk's tilt and the arms' flexion follow from the contacts, the surface
 * and the performer's body.
 *
 * - `plank`, the straight-arm front support: the body in one line from the
 *   feet to the shoulders over wrists plumb below them, on the floor or on a
 *   raised surface; `bottom`, the push-up's lowered key with the elbows at a
 *   right angle; `widePlank`/`wideBottom`, the same with the hands set wide,
 *   the upper arms abducted 25° and lowered with the elbows flared to 55°
 *   (after the wide base of Cogley et al. 2005, J Strength Cond Res
 *   19(3):628).
 * - `pike`/`pikeBottom`, the hips flexed to a right angle with straight
 *   limbs, the head lowered toward the floor between the hands (the trunk
 *   points 45° below the horizontal at the top).
 * - `lean`, standing bent onto the palms on a surface near hip height;
 *   `sidePlankLeft`/`sidePlankRight`, the straight-arm side plank by the
 *   bearing hand.
 * - `crouch`, the get-up route's deep squat with the palms flat on the floor
 *   ahead; `crouchBack`, the same with the palms reaching the floor behind;
 *   `halfPlankLeft`/`halfPlankRight`, the step between the crouch and the
 *   plank by the leg already back; `climbLeft`/`climbRight`, a mountain
 *   climber's keys by the knee driven in.
 */
export const MAT_OUTCOMES = {
  plank: { shape: [STRAIGHT, ...PLUMB], prefer: { joints: FLAT } },
  bottom: { shape: [STRAIGHT], angles: ELBOWS, prefer: { joints: FLAT } },
  widePlank: { shape: [STRAIGHT], prefer: { joints: flared(25) } },
  wideBottom: {
    shape: [STRAIGHT],
    angles: ELBOWS,
    prefer: { joints: flared(55) },
  },
  pike: {
    shape: [{ type: "trunk", elevation: -45 }],
    prefer: { joints: { ...FLAT, ...STRAIGHT_ARMS, ...STRAIGHT_LEGS } },
  },
  pikeBottom: {
    angles: ELBOWS,
    prefer: { joints: { ...FLAT, ...STRAIGHT_LEGS } },
  },
  lean: {
    prefer: {
      joints: {
        ...LEVEL_BASE,
        ...FLAT,
        ...STRAIGHT_ARMS,
      },
    },
  },
  sidePlankLeft: sidePlank("left"),
  sidePlankRight: sidePlank("right"),
  crouch: {
    prefer: {
      joints: { ...LEVEL_BASE, ...GET_UP_POSES.squat.joints, ...FLAT },
    },
  },
  // The palms behind the feet: no declaration places them, so the arms reach
  // back as authored (provisional).
  crouchBack: {
    prefer: {
      joints: {
        ...LEVEL_BASE,
        ...SQUAT,
        ...FLAT,
        leftUpperArm: [-40, 10, 0],
        rightUpperArm: [-40, 10, 0],
        ...STRAIGHT_ARMS,
      },
    },
  },
  halfPlankLeft: halfPlank("left"),
  halfPlankRight: halfPlank("right"),
  climbLeft: climber("left"),
  climbRight: climber("right"),
} satisfies Readonly<Record<string, IMatPose>>;
