import type { IHumanPosture } from "./IHumanPosture";

/**
 * The hand of the A-pose, at ease, in degrees: the left hand of SOMA-X's template rig in its bind pose.
 *
 * @reference NVIDIA SOMA-X, assets/SOMA_template_rig.usda at 01ab5b5c0876058bd27d34b1607d74b2e55e0cf4 (Apache-2.0); https://github.com/NVlabs/SOMA-X
 */
export const HUMAN_POSTURE_A_HAND: Pick<IHumanPosture, "fingers" | "thumb"> = {
  fingers: {
    index: { spread: 2.9, flexion: -3.1, pip: 15.5, dip: 3.2 },
    middle: { spread: -11.5, flexion: 6.4, pip: 14, dip: 7.1 },
    ring: { spread: -14.8, flexion: 9.4, pip: 21, dip: -2.3 },
    little: { spread: -26.1, flexion: 21.5, pip: -2.7, dip: 4.9 },
  },
  thumb: {
    metacarpal: { spread: 17.6, flexion: 26.5 },
    proximal: { spread: 16.8, flexion: 23.2 },
    distal: { spread: 20.8, flexion: 23 },
  },
};
