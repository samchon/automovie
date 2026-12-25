import type { IHumanPosture } from "./IHumanPosture";

/** Every angle at its zero: arms hung straight with the thumbs forward, legs together. */
export const HUMAN_POSTURE_ANATOMICAL: IHumanPosture = {
  shoulderAbduction: 0,
  elbowFlexion: 0,
  hipAbduction: 0,
  fingers: {
    index: { spread: 0, flexion: 0, pip: 0, dip: 0 },
    middle: { spread: 0, flexion: 0, pip: 0, dip: 0 },
    ring: { spread: 0, flexion: 0, pip: 0, dip: 0 },
    little: { spread: 0, flexion: 0, pip: 0, dip: 0 },
  },
  thumb: {
    metacarpal: { spread: 0, flexion: 0 },
    proximal: { spread: 0, flexion: 0 },
    distal: { spread: 0, flexion: 0 },
  },
};
