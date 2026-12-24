import type { IHumanHandThumbPosture } from "../IHumanHandThumbPosture";

/**
 * The thumb's CMC from the index finger's knuckle, per distance from the wrist to the third knuckle, and its bones in degrees.
 *
 * The directions between the joints of one hand, the left of NVIDIA SOMA-X in its bind pose:
 * assets/SOMA_template_rig.usda, revision 01ab5b5c0876058bd27d34b1607d74b2e55e0cf4, Apache-2.0. See NOTICE.
 */
export const HUMAN_HAND_POSTURE_THUMB: IHumanHandThumbPosture = {
  base: [-0.8162, 0.0594, 0.1117],
  metacarpal: [17.6, 26.5],
  proximal: [16.8, 23.2],
  distal: [20.8, 23],
};
