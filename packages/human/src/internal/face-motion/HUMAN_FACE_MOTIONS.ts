import type { IHumanFaceMotion } from "./IHumanFaceMotion";

/**
 * The motions of the face's skin under its muscles, each at full strength.
 *
 * Twenty-three motions carry the direct channels of the face, for a channel of the left side
 * mirrors the one of the right. The jaw's channels turn its joint (`deriveHumanJawRig`), the gaze
 * turns the eyes and takes the lids along (`deriveHumanLidRig`), and `mouthClose` seals the lips
 * (`HUMAN_LIP_CLOSURE`), so none of them has a motion here. The `shifts` of a motion of the lids are
 * what its muscle draws of the skin round them, and its `lids` the way of the lids themselves.
 *
 * Derived: the shifts are those of the CC0 face targets of MakeHuman at the same places, over the
 * distance between that head's eyes, rounded to a hundredth. Of the places that a target moves, only
 * those are stated without which the skin between them comes out otherwise. The ways of the lids are
 * the turns that the margins of a sculpted face make about the centre of its globe, over the opening
 * of that face, rounded to a hundredth.
 *
 * @reference P. Ekman and W. V. Friesen, Facial Action Coding System, 1978: the muscle of each
 *   motion.
 * @reference K. Waters, "A muscle model for animating three-dimensional facial expression",
 *   SIGGRAPH 1987, doi:10.1145/37401.37405: skin that follows the end of a muscle and fades to rest.
 * @reference [MPFB2](https://github.com/makehumancommunity/mpfb2) and
 *   [Anny](https://github.com/naver/anny) (CC0): the measured shifts of their face units, and the turns of the lids in `eyeWide`,
 *   `eyeSquint` and `cheekSquint`
 */
export const HUMAN_FACE_MOTIONS: Readonly<Record<string, IHumanFaceMotion>> = {
  /** Corrugator and depressor of the brow. */
  browDown: {
    sides: "each",
    shifts: {
      browInner: [0.02, -0.07, -0.06],
      browMiddle: [0.01, -0.08, -0.04],
      browOuter: [0.01, -0.07, -0.02],
      lidFold: [0.01, -0.03, -0.01],
      noseRoot: [0.01, -0.02, -0.01],
    },
  },

  /** The medial frontalis. The forehead under the hair holds. */
  browInnerUp: {
    sides: "together",
    shifts: {
      glabella: [0, 0.05, 0],
      browInner: [0, 0.06, 0],
      browMiddle: [0, 0.04, 0],
      lidFold: [0.01, 0.03, 0],
      forehead: [0, 0, 0],
      foreheadSide: [0, 0, 0],
      noseRoot: [0, 0.01, 0],
    },
  },

  /** The lateral frontalis. */
  browOuterUp: {
    sides: "each",
    shifts: {
      browOuter: [-0.02, 0.08, 0],
      temple: [0, 0, 0],
      foreheadSide: [0, 0, 0],
    },
  },

  /** Air held behind the closed lips. */
  cheekPuff: {
    sides: "together",
    shifts: {
      cheek: [0.16, 0, 0.05],
      cheekHollow: [0.22, 0.01, 0.05],
      cheekBack: [0.14, -0.05, 0.02],
      cornerFold: [0.16, 0.01, -0.01],
      modiolus: [0.12, 0, -0.04],
      upperBorderSide: [0.07, -0.01, -0.03],
      lowerBorderSide: [0.09, -0.01, -0.03],
    },
  },

  /**
   * The orbital part of the orbicularis of the eye, which lifts the cheek.
   *
   * ESTIMATE: the rear of the cheek takes half of the measured lift, for its skin is held to the
   * zygomatic arch.
   */
  cheekSquint: {
    sides: "each",
    shifts: {
      cheek: [-0.02, 0.15, 0.01],
      cheekTop: [0, 0.09, 0.01],
      cheekHollow: [-0.03, 0.09, 0.02],
      cheekBack: [-0.01, 0.05, 0],
      infraorbital: [-0.01, 0.03, 0.03],
      temple: [0, 0.01, -0.01],
      noseSide: [0, 0, 0],
    },
    lids: { upper: 0, lower: 0.1 },
  },

  /** The palpebral part of the orbicularis of the eye, held. */
  eyeSquint: {
    sides: "each",
    shifts: {
      underEye: [0.01, 0.03, -0.02],
      cheekTop: [0, 0.01, -0.02],
      cheek: [0, 0.02, -0.02],
      infraorbital: [0, 0.01, 0],
      temple: [0, 0, 0],
    },
    lids: { upper: 0, lower: 0.27 },
  },

  /** The levator of the upper lid, which draws the fold with it. */
  eyeWide: {
    sides: "each",
    shifts: { lidFold: [0, 0.01, 0], browMiddle: [0, 0, 0] },
    lids: { upper: -0.25, lower: 0 },
  },

  /**
   * The palpebral part of the orbicularis of the eye, closing.
   *
   * ESTIMATE: half of the measured fall of the fold, for the lid's own turn carries the rest. The
   * upper lid closes the eye alone, as it nearly does in life.
   */
  eyeBlink: {
    sides: "each",
    shifts: { lidFold: [0.02, -0.04, 0], infraorbital: [0, 0.02, 0], browMiddle: [0, 0, 0] },
    lids: { upper: 1, lower: 0 },
  },

  /** The buccinator. */
  mouthDimple: {
    sides: "each",
    shifts: {
      corner: [-0.06, 0.05, 0.08],
      modiolus: [-0.07, 0.04, 0.09],
      cheekHollow: [-0.05, 0.03, 0.04],
      cheek: [-0.03, 0.04, 0.03],
      upperEdgeSide: [-0.03, 0.02, 0.05],
      lowerBorderSide: [-0.02, 0.04, 0.07],
    },
  },

  /** The depressor of the mouth's corner. */
  mouthFrown: {
    sides: "each",
    shifts: {
      modiolus: [0, -0.1, 0.02],
      cornerFold: [0, -0.09, 0.02],
      underCorner: [0.01, -0.07, 0],
      nasolabial: [0, -0.06, 0.03],
      cheek: [0, -0.04, 0.01],
      upperEdgeSide: [0, -0.03, 0.01],
    },
  },

  /** The orbicularis of the mouth, its rim turned out. */
  mouthFunnel: {
    sides: "together",
    shifts: {
      upperEdge: [0.11, 0.08, 0],
      upperEdgeSide: [0.06, -0.03, -0.01],
      upperBorder: [0, 0.03, 0],
      lowerEdge: [0.06, -0.13, 0],
      lowerEdgeSide: [0.04, 0.01, -0.02],
      corner: [0.04, 0, -0.04],
      underCorner: [0.03, 0.01, -0.05],
      cornerFold: [0.01, -0.03, -0.05],
      ala: [0, -0.05, -0.03],
    },
  },

  /** The orbicularis of the mouth, drawn together. */
  mouthPucker: {
    sides: "together",
    shifts: {
      corner: [0.11, 0, -0.07],
      upperBorderSide: [0.13, 0.01, -0.05],
      lowerEdge: [0.14, -0.02, 0],
      lowerBorderSide: [0.06, 0.03, -0.06],
      cheekHollow: [0.09, 0.01, -0.06],
    },
  },

  /** The muscles of one corner, which draw the whole mouth to their side. */
  mouth: {
    sides: "each",
    shifts: {
      corner: [-0.11, 0.09, 0.1],
      cheekHollow: [-0.07, 0.14, 0.03],
      upperBorderSide: [-0.06, 0.02, 0.11],
      upperEdge: [-0.01, 0, 0.13],
      lowerEdge: [-0.03, 0.02, 0.14],
      lowerBorder: [-0.03, 0.02, 0.17],
    },
    across: {
      upperBorderSide: [0.01, -0.02, -0.14],
      nasolabial: [0.03, -0.04, -0.12],
      modiolus: [0.09, 0.02, -0.11],
    },
  },

  /** The depressor of the lower lip. */
  mouthLowerDown: {
    sides: "each",
    shifts: {
      lowerEdge: [0.01, -0.03, 0.02],
      lowerEdgeSide: [0, -0.07, 0.02],
      lowerBorder: [0.01, -0.02, 0.02],
      lowerBorderSide: [0.01, -0.08, 0.02],
      sublabial: [0.01, -0.03, 0.02],
      chin: [0, -0.03, 0.02],
      corner: [0, -0.01, 0],
    },
  },

  /** The orbicularis of the mouth, one side pressed flat. */
  mouthPress: {
    sides: "each",
    shifts: {
      corner: [0, 0.08, 0.1],
      lowerBorderSide: [0.02, 0.08, 0.09],
      upperEdgeSide: [0, 0.03, 0.05],
      nasolabial: [0.01, 0.02, 0.06],
      cornerFold: [0, 0.05, 0.09],
      cheekHollow: [-0.01, 0.04, 0.06],
    },
  },

  /** The orbicularis of the mouth, the lower rim turned in. */
  mouthRollLower: {
    sides: "together",
    shifts: {
      lowerEdge: [-0.07, 0.07, 0],
      lowerEdgeSide: [-0.03, 0.01, 0],
      lowerBorderSide: [0.03, 0.05, 0],
      sublabial: [0.08, 0.05, 0],
      chin: [0.05, 0.05, 0],
      corner: [0, 0, 0],
    },
  },

  /** The orbicularis of the mouth, the upper rim turned in. */
  mouthRollUpper: {
    sides: "together",
    shifts: {
      upperEdge: [-0.14, -0.05, 0],
      upperBorder: [-0.07, -0.12, 0],
      upperBorderSide: [-0.11, -0.04, -0.01],
      noseBase: [-0.02, -0.07, 0],
      ala: [0, -0.03, -0.01],
      cornerFold: [0.02, -0.01, 0],
      corner: [-0.02, 0, 0],
    },
  },

  /** The mentalis. */
  mouthShrugLower: {
    sides: "together",
    shifts: {
      lowerEdge: [0.06, 0.07, 0],
      lowerEdgeSide: [0.02, 0.03, 0.01],
      lowerBorder: [0.04, 0.09, 0],
      lowerBorderSide: [0.03, 0.05, -0.02],
      upperBorder: [0, 0, 0],
    },
  },

  /** The upper lip, lifted by the lower one under it. */
  mouthShrugUpper: {
    sides: "together",
    shifts: {
      upperEdge: [0.01, 0.06, 0],
      upperEdgeSide: [0.01, 0.03, 0],
      upperBorder: [-0.02, 0.07, 0],
      upperBorderSide: [0, 0.05, 0],
      noseBase: [-0.01, 0.02, 0],
      ala: [-0.01, 0.01, 0.01],
    },
  },

  /** The greater zygomatic. */
  mouthSmile: {
    sides: "each",
    shifts: {
      modiolus: [-0.1, 0.24, 0.13],
      cheek: [0.03, 0.12, 0.07],
      upperEdgeSide: [-0.02, 0.09, 0.05],
      lowerBorderSide: [-0.04, 0.15, 0.1],
    },
  },

  /** The risorius and the platysma. */
  mouthStretch: {
    sides: "each",
    shifts: {
      modiolus: [-0.07, -0.05, 0.1],
      cornerFold: [-0.02, -0.05, 0.07],
      nasolabial: [-0.03, -0.04, 0.06],
      cheek: [0.03, 0, 0.03],
      upperBorderSide: [-0.02, -0.02, 0.05],
      lowerEdgeSide: [-0.02, -0.02, 0.04],
    },
  },

  /** The levator of the upper lip. */
  mouthUpperUp: {
    sides: "each",
    shifts: {
      upperBorderSide: [0, 0.1, 0.03],
      upperBorder: [0, 0.02, -0.01],
      nasolabial: [-0.01, 0.06, 0.03],
      ala: [0, 0.04, 0.02],
      corner: [0, 0.03, 0],
    },
  },

  /** The levator of the wing of the nose, with the procerus. */
  noseSneer: {
    sides: "each",
    shifts: {
      ala: [-0.01, 0.05, 0.02],
      noseBase: [0, -0.01, 0.01],
      nasolabial: [0, 0.01, 0.01],
      upperBorder: [0, 0, 0],
      infraorbital: [0, 0.03, -0.02],
      noseRoot: [0.01, -0.01, -0.01],
      browInner: [0.01, -0.06, -0.04],
      foreheadSide: [0, -0.02, -0.01],
      cheek: [0, 0, -0.02],
    },
  },
};
