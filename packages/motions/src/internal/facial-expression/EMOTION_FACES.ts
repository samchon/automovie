import type { AutoMovieFacialControlChannel } from "@automovie/interface";

/**
 * The faces of an emotion that both a facial beat and a gesture show, each once and at its
 * fullest. Whoever shows one states the share of it. The weights are authored choices.
 *
 * `lead` comes first and `follow` is the part that comes a moment later, such as the cheeks
 * after the lip corners.
 */
export const EMOTION_FACES = {
  /** A smile that reaches the eyes. */
  smile: {
    lead: {
      mouthSmileLeft: 0.75, mouthSmileRight: 0.75, mouthDimpleLeft: 0.2, mouthDimpleRight: 0.2,
      jawOpen: 0.12,
    },
    follow: {
      cheekSquintLeft: 0.65, cheekSquintRight: 0.65, eyeSquintLeft: 0.45, eyeSquintRight: 0.45,
    },
  },

  /** Open and radiant. */
  grin: {
    lead: {
      mouthSmileLeft: 0.9, mouthSmileRight: 0.9,
      jawOpen: 0.28, mouthUpperUpLeft: 0.25, mouthUpperUpRight: 0.25,
    },
    follow: {
      cheekSquintLeft: 0.8, cheekSquintRight: 0.8, eyeSquintLeft: 0.55, eyeSquintRight: 0.55,
    },
  },

  /** Beaten: the inner brows up, the lids heavy, the eyes down. */
  dejected: {
    lead: {
      browInnerUpLeft: 0.6, browInnerUpRight: 0.6, mouthFrownLeft: 0.65, mouthFrownRight: 0.65,
      mouthShrugLower: 0.45, eyeDroopLeft: 0.55, eyeDroopRight: 0.55,
      eyeLookDownLeft: 0.6, eyeLookDownRight: 0.6,
    },
  },

  /** The brows lowered over fixed eyes, the lips pressed. */
  stern: {
    lead: {
      browDownLeft: 0.65, browDownRight: 0.65, eyeSquintLeft: 0.5, eyeSquintRight: 0.5,
      mouthPressLeft: 0.35, mouthPressRight: 0.35,
    },
  },

  /** Taken aback: the brows up, the eyes wide, the jaw fallen. */
  startled: {
    lead: {
      browInnerUp: 0.85, browOuterUpLeft: 0.85, browOuterUpRight: 0.85, eyeWideLeft: 0.85,
      eyeWideRight: 0.85, jawOpen: 0.5,
    },
  },

  /** Put off: the nose wrinkled, the upper lip raised. */
  disgusted: {
    lead: {
      noseSneerLeft: 0.85, noseSneerRight: 0.85, mouthUpperUpLeft: 0.65, mouthUpperUpRight: 0.65,
      nasolabialDeepenLeft: 0.6, nasolabialDeepenRight: 0.6, eyeSquintLeft: 0.5, eyeSquintRight: 0.5,
      browDownLeft: 0.4, browDownRight: 0.4, mouthFrownLeft: 0.35, mouthFrownRight: 0.35,
    },
  },

  /** Without interest: the lids heavy, the mouth slack at its corners. Where the eyes drift is not part of it. */
  bored: {
    lead: {
      eyeDroopLeft: 0.55, eyeDroopRight: 0.55, mouthFrownLeft: 0.15, mouthFrownRight: 0.15,
      mouthShrugLower: 0.2,
    },
  },

  /** The eyes narrowed, the cheeks raised. */
  squinting: {
    lead: {
      eyeSquintLeft: 0.75, eyeSquintRight: 0.75, cheekSquintLeft: 0.35, cheekSquintRight: 0.35,
      browDownLeft: 0.4, browDownRight: 0.4,
    },
  },
} as const satisfies Record<string, Record<string, Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>>>;
