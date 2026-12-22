import type { IAutoMovieExpressionRecipe } from "@automovie/interface";

/** Whole faces that go with a gesture, at the gesture's fullest. The weights are authored choices. */
export const GESTURE_FACES = {
  /** Warm, the eyes in it. */
  smile: {
    name: "gestureSmile", bases: [],
    channels: {
      mouthSmileLeft: 0.55, mouthSmileRight: 0.55, cheekSquintLeft: 0.35, cheekSquintRight: 0.35,
      eyeSquintLeft: 0.2, eyeSquintRight: 0.2,
    },
  },

  /** Beaming, the mouth open. */
  grin: {
    name: "gestureGrin", bases: [],
    channels: {
      mouthSmileLeft: 0.85, mouthSmileRight: 0.85, jawOpen: 0.25, mouthUpperUpLeft: 0.2,
      mouthUpperUpRight: 0.2, cheekSquintLeft: 0.7, cheekSquintRight: 0.7,
      eyeSquintLeft: 0.45, eyeSquintRight: 0.45,
    },
  },

  /** The brows lowered and the eyes fixed. */
  stern: {
    name: "gestureStern", bases: [],
    channels: {
      browDownLeft: 0.55, browDownRight: 0.55, eyeSquintLeft: 0.25, eyeSquintRight: 0.25,
      mouthPressLeft: 0.35, mouthPressRight: 0.35,
    },
  },

  /** Disapproving. */
  frown: {
    name: "gestureFrown", bases: [],
    channels: {
      browDownLeft: 0.5, browDownRight: 0.5, mouthFrownLeft: 0.5, mouthFrownRight: 0.5,
      mouthShrugLower: 0.25,
    },
  },

  /** I do not know: the brows up, the mouth drawn down. */
  doubtful: {
    name: "gestureDoubtful", bases: [],
    channels: {
      browInnerUp: 0.5, browOuterUpLeft: 0.4, browOuterUpRight: 0.4, mouthFrownLeft: 0.45,
      mouthFrownRight: 0.45, mouthShrugLower: 0.4,
    },
  },

  /** At the end of one's patience: the brows down, the lids shut, a breath let out. */
  exasperated: {
    name: "gestureExasperated", bases: [],
    channels: {
      eyeBlinkLeft: 1, eyeBlinkRight: 1, eyeSquintLeft: 0.5, eyeSquintRight: 0.5,
      browDownLeft: 0.6, browDownRight: 0.6, mouthPressLeft: 0.3, mouthPressRight: 0.3,
    },
  },

  /** The lids closed in peace. */
  serene: {
    name: "gestureSerene", bases: [],
    channels: { eyeBlinkLeft: 1, eyeBlinkRight: 1, mouthClose: 0.15 },
  },

  /** Imploring: the inner brows raised, the lips parted. */
  imploring: {
    name: "gestureImploring", bases: [],
    channels: {
      browInnerUpLeft: 0.8, browInnerUpRight: 0.8, eyeWideLeft: 0.2, eyeWideRight: 0.2,
      mouthFrownLeft: 0.25, mouthFrownRight: 0.25, jawOpen: 0.1,
    },
  },

  /** Beaten: the lids heavy, the eyes down, the mouth slack. */
  defeated: {
    name: "gestureDefeated", bases: [],
    channels: {
      browInnerUpLeft: 0.45, browInnerUpRight: 0.45, eyeDroopLeft: 0.45, eyeDroopRight: 0.45,
      eyeLookDownLeft: 0.5, eyeLookDownRight: 0.5, mouthFrownLeft: 0.35, mouthFrownRight: 0.35,
      jawOpen: 0.12,
    },
  },

  /** Set on it. */
  determined: {
    name: "gestureDetermined", bases: [],
    channels: {
      browDownLeft: 0.35, browDownRight: 0.35, mouthPressLeft: 0.45, mouthPressRight: 0.45,
      nostrilDilateLeft: 0.3, nostrilDilateRight: 0.3,
    },
  },

  /** The lips pursed behind the finger. */
  hush: {
    name: "gestureHush", bases: [],
    channels: { mouthPucker: 0.55, mouthFunnel: 0.15 },
  },

  /** Pursed lips and wide eyes: now. */
  hushUrgent: {
    name: "gestureHushUrgent", bases: [],
    channels: {
      mouthPucker: 0.55, mouthFunnel: 0.15, eyeWideLeft: 0.55, eyeWideRight: 0.55,
      browInnerUp: 0.35, browOuterUpLeft: 0.35, browOuterUpRight: 0.35,
    },
  },

  /** Pursed lips with the brows raised in on it. */
  hushConspiratorial: {
    name: "gestureHushConspiratorial", bases: [],
    channels: {
      mouthPucker: 0.55, mouthFunnel: 0.15, browOuterUpLeft: 0.5, browOuterUpRight: 0.5,
      eyeSquintLeft: 0.3, eyeSquintRight: 0.3,
    },
  },

  /** Straining to hear. */
  listening: {
    name: "gestureListening", bases: [],
    channels: {
      eyeSquintLeft: 0.45, eyeSquintRight: 0.45, browDownLeft: 0.3, browDownRight: 0.3,
      browInnerUp: 0.2, jawOpen: 0.05,
    },
  },

  /** Out of patience with the other: the brows up, the lips pursed. */
  impatient: {
    name: "gestureImpatient", bases: [],
    channels: {
      browOuterUpLeft: 0.55, browOuterUpRight: 0.55, browInnerUp: 0.3, mouthPucker: 0.3,
      mouthPressLeft: 0.3, mouthPressRight: 0.3,
    },
  },

  /** A sly smile through narrowed eyes. */
  sly: {
    name: "gestureSly", bases: [],
    channels: {
      mouthSmileLeft: 0.25, mouthSmileRight: 0.6, mouthDimpleRight: 0.3, mouthClose: 0.3,
      eyeSquintLeft: 0.45, eyeSquintRight: 0.45, browDownLeft: 0.25, browDownRight: 0.25,
    },
  },

  /** Lips for a kiss, the lids closed. */
  kiss: {
    name: "gestureKiss", bases: [],
    channels: { mouthPucker: 0.7, eyeBlinkLeft: 0.9, eyeBlinkRight: 0.9 },
  },

  /** An idea: the brows shoot up. */
  eureka: {
    name: "gestureEureka", bases: [],
    channels: {
      browInnerUp: 0.7, browOuterUpLeft: 0.7, browOuterUpRight: 0.7, eyeWideLeft: 0.4,
      eyeWideRight: 0.4, jawOpen: 0.15, mouthSmileLeft: 0.3, mouthSmileRight: 0.3,
    },
  },

  /** Hoping against hope: the lids squeezed, the lip bitten. */
  hopeful: {
    name: "gestureHopeful", bases: [],
    channels: {
      eyeBlinkLeft: 0.95, eyeBlinkRight: 0.95, eyeSquintLeft: 0.5, eyeSquintRight: 0.5,
      browInnerUp: 0.5, lipBiteLower: 0.5,
    },
  },

  /** Turned inward on a thought. */
  thoughtful: {
    name: "gestureThoughtful", bases: [],
    channels: {
      browDownLeft: 0.3, browDownRight: 0.3, eyeSquintLeft: 0.2, eyeSquintRight: 0.2,
      mouthPucker: 0.15,
    },
  },

  /** A headache behind closed lids. */
  aching: {
    name: "gestureAching", bases: [],
    channels: {
      eyeBlinkLeft: 1, eyeBlinkRight: 1, eyeSquintLeft: 0.6, eyeSquintRight: 0.6,
      browDownLeft: 0.6, browDownRight: 0.6, browInnerUp: 0.2, jawOpen: 0.08,
    },
  },

  /** A smile that asks for pardon. */
  sheepish: {
    name: "gestureSheepish", bases: [],
    channels: {
      mouthSmileLeft: 0.35, mouthSmileRight: 0.35, mouthPressLeft: 0.35, mouthPressRight: 0.35,
      browInnerUp: 0.35, eyeLookDownLeft: 0.4, eyeLookDownRight: 0.4,
    },
  },

  /** Taken aback: the brows up, the eyes wide, the jaw fallen. */
  shocked: {
    name: "gestureShocked", bases: [],
    channels: {
      browInnerUp: 0.7, browOuterUpLeft: 0.7, browOuterUpRight: 0.7, eyeWideLeft: 0.7,
      eyeWideRight: 0.7, jawOpen: 0.4,
    },
  },

  /** Revolted: the nose wrinkled, the upper lip raised. */
  disgusted: {
    name: "gestureDisgusted", bases: [],
    channels: {
      noseSneerLeft: 0.7, noseSneerRight: 0.7, mouthUpperUpLeft: 0.45, mouthUpperUpRight: 0.45,
      browDownLeft: 0.5, browDownRight: 0.5, eyeSquintLeft: 0.5, eyeSquintRight: 0.5,
      mouthFrownLeft: 0.4, mouthFrownRight: 0.4,
    },
  },

  /** Against a loud noise or a hard glare: the lids squeezed, the mouth stretched. */
  wincing: {
    name: "gestureWincing", bases: [],
    channels: {
      eyeBlinkLeft: 0.9, eyeBlinkRight: 0.9, eyeSquintLeft: 0.8, eyeSquintRight: 0.8,
      browDownLeft: 0.6, browDownRight: 0.6, mouthStretchLeft: 0.4, mouthStretchRight: 0.4,
    },
  },

  /** Peering into the distance. */
  squinting: {
    name: "gestureSquinting", bases: [],
    channels: {
      eyeSquintLeft: 0.6, eyeSquintRight: 0.6, browDownLeft: 0.35, browDownRight: 0.35,
      cheekSquintLeft: 0.3, cheekSquintRight: 0.3,
    },
  },

  /** Nothing to do: the lids heavy, the mouth flat. */
  bored: {
    name: "gestureBored", bases: [],
    channels: { eyeDroopLeft: 0.4, eyeDroopRight: 0.4, mouthPressLeft: 0.2, mouthPressRight: 0.2 },
  },

  /** Close to tears: the inner brows raised, the lips drawn down. */
  tearful: {
    name: "gestureTearful", bases: [],
    channels: {
      browInnerUpLeft: 0.7, browInnerUpRight: 0.7, eyeSquintLeft: 0.35, eyeSquintRight: 0.35,
      mouthFrownLeft: 0.5, mouthFrownRight: 0.5, chinDimple: 0.4,
    },
  },

  /** A long breath let out through rounded lips. */
  blowing: {
    name: "gestureBlowing", bases: [],
    channels: { mouthFunnel: 0.4, mouthPucker: 0.5, cheekPuff: 0.25 },
  },

  /** A wide yawn. */
  yawn: {
    name: "gestureYawn", bases: [],
    channels: {
      jawOpen: 0.85, mouthStretchLeft: 0.3, mouthStretchRight: 0.3, eyeBlinkLeft: 0.9,
      eyeBlinkRight: 0.9, eyeSquintLeft: 0.5, eyeSquintRight: 0.5, browInnerUp: 0.3,
    },
  },
} as const satisfies Record<string, IAutoMovieExpressionRecipe>;
