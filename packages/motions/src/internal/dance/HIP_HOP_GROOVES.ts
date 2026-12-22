import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import type { IDanceRoutine } from "./IDanceRoutine";

/** Street dances low in the knees. */
export const HIP_HOP_GROOVES = {
  /** A cross step, a hit of the chest on two and four, and a wave out along the right arm. */
  crossWave: {
    beats: 4, lift: 0.02,
    steps: [
      { at: 0, side: "right", out: -1.4, ahead: 0.7 },
      { at: 4, side: "left", out: 0.5 },
      { at: 8, side: "right", out: 0 },
      { at: 12, side: "left", out: 0 },
    ],
    moves: [
      { type: "bounce", knee: 28, pitch: 8, pattern: [1, 0.6] },
      { type: "joints", snap: 0.08, pattern: [0, 1], angles: { chest: [-9, 0, 0] } },
      { type: "joints", snap: 0.06, pattern: [1, 0, 0, 0], angles: { leftLowerArm: [60, 0, 0], rightLowerArm: [60, 0, 0] } },
      Groove.nod({ degrees: 8 }),
    ],
    waves: [{
      at: 8,
      chain: [
        { rightShoulder: [0, 12, 0] }, { rightUpperArm: [0, 40, 0] }, { rightLowerArm: [45, 0, 0] },
        { rightHand: [-30, 0, 0] },
        { rightIndexProximal: [35, 0, 0], rightMiddleProximal: [35, 0, 0], rightRingProximal: [35, 0, 0], rightLittleProximal: [35, 0, 0] },
      ],
    }],
  },

  /** Planted feet, and a stop of ribs and shoulders on every beat. */
  isolation: {
    beats: 4,
    moves: [
      { type: "bounce", knee: 24, pitch: 6 },
      { type: "joints", snap: 0.07, angles: { chest: [-8, 0, 0] }, other: { chest: [6, 0, 0] } },
      Groove.shoulders({ degrees: 12, snap: 0.07, pattern: [0, 1] }),
    ],
  },
} as const satisfies Readonly<Record<string, IDanceRoutine>>;
