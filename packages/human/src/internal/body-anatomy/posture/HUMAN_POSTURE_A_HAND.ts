import type { IHumanPosture } from "./IHumanPosture";

/**
 * The hand of the A-pose, at ease, in degrees: the left hand of SOMA-X's template rig in its bind pose,
 * with the little finger's PIP angle (-2.7 degrees in the raw rig) clamped to 0 degrees so every joint
 * lies within its anatomical range of motion (`MIDDLE_JOINT`, 0 to 115 degrees).
 *
 * @reference [SOMA-X](https://github.com/NVlabs/SOMA-X): its template rig
 */
export const HUMAN_POSTURE_A_HAND: Pick<IHumanPosture, "fingers" | "thumb"> = {
  fingers: {
    index: { spread: 2.9, flexion: -3.1, pip: 15.5, dip: 3.2 },
    middle: { spread: -11.5, flexion: 6.4, pip: 14, dip: 7.1 },
    ring: { spread: -14.8, flexion: 9.4, pip: 21, dip: -2.3 },
    little: { spread: -26.1, flexion: 21.5, pip: 0, dip: 4.9 },
  },
  thumb: {
    metacarpal: { spread: 17.6, flexion: 26.5 },
    proximal: { spread: 16.8, flexion: 23.2 },
    distal: { spread: 20.8, flexion: 23 },
  },
};
