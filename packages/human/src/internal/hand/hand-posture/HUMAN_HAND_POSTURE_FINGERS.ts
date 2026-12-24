import type { IHumanHandFingerPosture } from "../IHumanHandFingerPosture";

/**
 * The fingers, index to little: the knuckles' arch per the wrist-to-knuckle-III reach, and the bones in degrees.
 *
 * Read from the directions between the joints of one hand, the left of the template in its bind pose.
 *
 * @reference NVIDIA SOMA-X, assets/SOMA_template_rig.usda at 01ab5b5c0876058bd27d34b1607d74b2e55e0cf4 (Apache-2.0); https://github.com/NVlabs/SOMA-X
 */
export const HUMAN_HAND_POSTURE_FINGERS: IHumanHandFingerPosture = {
  arch: [0.1024, 0, 0.0183, 0.1024],
  proximal: [-3.1, 6.4, 9.4, 21.5],
  spread: [2.9, -11.5, -14.8, -26.1],
  pip: [15.5, 14, 21, -2.7],
  dip: [3.2, 7.1, -2.3, 4.9],
};
