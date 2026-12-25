import type { HUMAN_FACE_BASE_NAMES } from "./HUMAN_FACE_BASE_NAMES";

/**
 * The acting muscles that the 52 channels do not separate, each with what a face
 * without a shape or joint of its own for it shows instead.
 *
 * A row names channels of the 52 and the share of the weight that each takes. The
 * shares are estimates: a channel split in two halves its parent, a hanging lid covers
 * half the eye, and a muscle that the 52 lack borrows a little of its neighbour. An
 * empty row has no neighbour that would show the same act.
 */
export const HUMAN_FACE_STAND_INS = {
  /** Raises the inner end of the left brow alone. */
  browInnerUpLeft: [["browInnerUp", 0.5]],
  /** Raises the inner end of the right brow alone. */
  browInnerUpRight: [["browInnerUp", 0.5]],
  /** Lets the left upper lid hang, without the act of a blink. */
  eyeDroopLeft: [["eyeBlinkLeft", 0.5]],
  /** Lets the right upper lid hang, without the act of a blink. */
  eyeDroopRight: [["eyeBlinkRight", 0.5]],
  /** Flares the left nostril. */
  nostrilDilateLeft: [["noseSneerLeft", 0.25]],
  /** Flares the right nostril. */
  nostrilDilateRight: [["noseSneerRight", 0.25]],
  /** Narrows the left nostril. */
  nostrilCompressLeft: [],
  /** Narrows the right nostril. */
  nostrilCompressRight: [],
  /** Deepens the fold from the left nostril to the mouth's corner. */
  nasolabialDeepenLeft: [["mouthUpperUpLeft", 0.25]],
  /** Deepens the fold from the right nostril to the mouth's corner. */
  nasolabialDeepenRight: [["mouthUpperUpRight", 0.25]],
  /** Takes the lower lip between the teeth. */
  lipBiteLower: [["mouthRollLower", 1]],
  /** Takes the upper lip between the teeth. */
  lipBiteUpper: [["mouthRollUpper", 1]],
  /** Draws both lips in over the teeth. */
  lipSuckInward: [
    ["mouthRollLower", 1],
    ["mouthRollUpper", 1],
  ],
  /** Bunches and dimples the chin. */
  chinDimple: [["mouthShrugLower", 0.5]],
  /** Tenses the cords at the left of the neck. */
  neckTensionLeft: [],
  /** Tenses the cords at the right of the neck. */
  neckTensionRight: [],
  /** Lifts the tongue's tip. */
  tongueTipUp: [],
  /** Turns the tongue's tip to the person's left. */
  tongueTipLeft: [],
  /** Turns the tongue's tip to the person's right. */
  tongueTipRight: [],
  /**
   * Passes the tongue over the lips. The weight is how much of the sweep is done: at 0.2 the tongue
   * is at the left corner of the mouth, at 0.5 on the upper lip and at 0.8 at the right corner, and
   * at 0 and at 1 it is in the mouth.
   */
  tongueLickSweep: [["tongueOut", 0.5]],
} as const satisfies Readonly<
  Record<string, readonly (readonly [(typeof HUMAN_FACE_BASE_NAMES)[number], number])[]>
>;
