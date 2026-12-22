import type { IAutoMovieExpressionRecipe } from "@automovie/interface";

/** Whole faces kept through a carriage, at their fullest. The weights are authored choices. */
export const CARRIAGE_FACES = {
  /** At ease, a trace of a smile. */
  content: {
    name: "carriageContent", bases: [],
    channels: { mouthSmileLeft: 0.2, mouthSmileRight: 0.2, cheekSquintLeft: 0.1, cheekSquintRight: 0.1 },
  },

  /** Sure of oneself: one corner of the mouth up, the lids a little low. */
  smirk: {
    name: "carriageSmirk", bases: [],
    channels: {
      mouthSmileLeft: 0.1, mouthSmileRight: 0.4, mouthDimpleRight: 0.25, eyeSquintLeft: 0.25, eyeSquintRight: 0.25,
    },
  },

  /** Ill at ease: the inner brows up, the lips pressed. */
  worried: {
    name: "carriageWorried", bases: [],
    channels: {
      browInnerUpLeft: 0.55, browInnerUpRight: 0.55, mouthPressLeft: 0.35, mouthPressRight: 0.35,
      eyeWideLeft: 0.15, eyeWideRight: 0.15,
    },
  },

  /** Watchful: the eyes open, the mouth shut. */
  alert: {
    name: "carriageAlert", bases: [],
    channels: { eyeWideLeft: 0.3, eyeWideRight: 0.3, browOuterUpLeft: 0.15, browOuterUpRight: 0.15, mouthClose: 0.15 },
  },

  /** Terror: the eyes wide, the mouth stretched open. */
  terrified: {
    name: "carriageTerrified", bases: [],
    channels: {
      eyeWideLeft: 0.8, eyeWideRight: 0.8, browInnerUpLeft: 0.7, browInnerUpRight: 0.7,
      mouthStretchLeft: 0.6, mouthStretchRight: 0.6, jawOpen: 0.35, neckTensionLeft: 0.4, neckTensionRight: 0.4,
    },
  },

  /** Rage held in: the brows down, the jaw set, the nostrils wide. */
  scowling: {
    name: "carriageScowling", bases: [],
    channels: {
      browDownLeft: 0.8, browDownRight: 0.8, eyeSquintLeft: 0.35, eyeSquintRight: 0.35, noseSneerLeft: 0.3,
      noseSneerRight: 0.3, mouthPressLeft: 0.6, mouthPressRight: 0.6, nostrilDilateLeft: 0.4, nostrilDilateRight: 0.4,
    },
  },

  /** Out of breath: the mouth open, the lids heavy. */
  panting: {
    name: "carriagePanting", bases: [],
    channels: {
      jawOpen: 0.35, eyeDroopLeft: 0.4, eyeDroopRight: 0.4, browInnerUpLeft: 0.35, browInnerUpRight: 0.35,
      mouthStretchLeft: 0.15, mouthStretchRight: 0.15,
    },
  },

  /** Drunk: the lids half down, the mouth slack. */
  bleary: {
    name: "carriageBleary", bases: [],
    channels: { eyeDroopLeft: 0.55, eyeDroopRight: 0.55, jawOpen: 0.12, browOuterUpLeft: 0.2, browOuterUpRight: 0.2 },
  },

  /** Strained by an ache. */
  strained: {
    name: "carriageStrained", bases: [],
    channels: {
      browDownLeft: 0.3, browDownRight: 0.3, browInnerUp: 0.2, mouthPressLeft: 0.3, mouthPressRight: 0.3,
    },
  },

  /** A stab of pain: the lids squeezed, the teeth set. */
  wincing: {
    name: "carriageWincing", bases: [],
    channels: {
      browDownLeft: 0.7, browDownRight: 0.7, eyeSquintLeft: 0.8, eyeSquintRight: 0.8, cheekSquintLeft: 0.5,
      cheekSquintRight: 0.5, mouthStretchLeft: 0.4, mouthStretchRight: 0.4, noseSneerLeft: 0.3, noseSneerRight: 0.3,
    },
  },

  /** Nothing to do: the lids low, the mouth slack. */
  bored: {
    name: "carriageBored", bases: [],
    channels: { eyeDroopLeft: 0.45, eyeDroopRight: 0.45, mouthFrownLeft: 0.15, mouthFrownRight: 0.15, jawOpen: 0.04 },
  },

  /** Taking in what is said. */
  attentive: {
    name: "carriageAttentive", bases: [],
    channels: { browInnerUp: 0.2, browOuterUpLeft: 0.15, browOuterUpRight: 0.15, mouthSmileLeft: 0.12, mouthSmileRight: 0.12 },
  },

  /** Fast asleep: the lids closed without strain, the jaw slack. */
  asleep: {
    name: "carriageAsleep", bases: [],
    channels: { eyeBlinkLeft: 1, eyeBlinkRight: 1, jawOpen: 0.05 },
  },

  /** Braced against the cold: the eyes narrowed, the lips drawn in. */
  freezing: {
    name: "carriageFreezing", bases: [],
    channels: {
      eyeSquintLeft: 0.5, eyeSquintRight: 0.5, browDownLeft: 0.35, browDownRight: 0.35, browInnerUp: 0.25,
      mouthPressLeft: 0.45, mouthPressRight: 0.45, lipSuckInward: 0.25,
    },
  },
} as const satisfies Record<string, IAutoMovieExpressionRecipe>;
