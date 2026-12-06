import type { IKey as ISkydivePosesKey } from "./IKey";
import { pose as skydivePosesPose } from "./pose";

/*
 * The parachute jump's key poses, as whole-body tilt and joint angles in
 * degrees (`[flexion, abduction, twist]`), all provisional: the belly-to-earth
 * arch with the hips pressed forward, the limbs spread and bent and the head
 * up, as the USPA Skydiver's Information Manual teaches it; the upright hang
 * under the canopy with the hands up on the toggles; hands a riser's width
 * apart; the flare with both toggles pulled down and the feet and knees
 * together; and the parachute landing fall's keys from the feet to the side of
 * the back, as US Army FM 3-21.220 orders its five points of contact.
 */

/**
 * The landing fall's keys after the flare: the calf, the thigh, the buttock
 * and the push-up muscle; the lying side ends it.
 */
export const PLF: readonly ISkydivePosesKey[] = [
  {
    ratio: 0.2,
    pose: skydivePosesPose(10, -20, {
      leg: [50, 0, 0],
      knee: 70,
      arm: [20, 15, 0],
      elbow: 60,
      neck: 20,
    }),
  },
  {
    ratio: 0.4,
    pose: skydivePosesPose(5, -50, {
      leg: [70, 0, 0],
      knee: 90,
      arm: [20, 15, 0],
      elbow: 80,
      neck: 30,
    }),
  },
  {
    ratio: 0.6,
    pose: skydivePosesPose(-20, -70, {
      leg: [70, 0, 0],
      knee: 90,
      arm: [30, 10, 0],
      elbow: 90,
      neck: 30,
    }),
  },
  {
    ratio: 0.8,
    pose: skydivePosesPose(-40, -88, {
      leg: [50, 0, 0],
      knee: 70,
      arm: [40, 10, 0],
      elbow: 90,
      neck: 20,
    }),
  },
];
