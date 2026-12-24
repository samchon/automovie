import type { AutoMovieArkitChannel } from "./AutoMovieArkitChannel";

/**
 * A facial control channel: ARKit's 52 blendshapes and the acting muscles they
 * do not separate.
 *
 * Every channel is a weight in `[0, 1]` and rests at 0. A face that has a
 * channel plays it as written. A face without one plays its projection onto the
 * 52, stated at each channel below: the projected weight adds to the weight
 * already on the base channel, and the sum stops at 1. A channel without a
 * projection is reported as unmapped on such a face.
 *
 * The names of the additions are AutoMovie's own.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export type AutoMovieFacialControlChannel =
  | AutoMovieArkitChannel
  /** Raises the inner end of the left brow alone. Projects half onto `browInnerUp`. */
  | "browInnerUpLeft"
  /** Raises the inner end of the right brow alone. Projects half onto `browInnerUp`. */
  | "browInnerUpRight"
  /** Lets the left upper lid hang, without the act of a blink. Projects half onto `eyeBlinkLeft`. */
  | "eyeDroopLeft"
  /** Lets the right upper lid hang, without the act of a blink. Projects half onto `eyeBlinkRight`. */
  | "eyeDroopRight"
  /** Flares the left nostril. Projects a quarter onto `noseSneerLeft`. */
  | "nostrilDilateLeft"
  /** Flares the right nostril. Projects a quarter onto `noseSneerRight`. */
  | "nostrilDilateRight"
  /** Narrows the left nostril. It has no projection: no base channel narrows a nostril. */
  | "nostrilCompressLeft"
  /** Narrows the right nostril. It has no projection: no base channel narrows a nostril. */
  | "nostrilCompressRight"
  /** Deepens the fold from the left nostril to the mouth's corner. Projects a quarter onto `mouthUpperUpLeft`. */
  | "nasolabialDeepenLeft"
  /** Deepens the fold from the right nostril to the mouth's corner. Projects a quarter onto `mouthUpperUpRight`. */
  | "nasolabialDeepenRight"
  /** Takes the lower lip between the teeth. Projects whole onto `mouthRollLower`. */
  | "lipBiteLower"
  /** Takes the upper lip between the teeth. Projects whole onto `mouthRollUpper`. */
  | "lipBiteUpper"
  /** Draws both lips in over the teeth. Projects whole onto `mouthRollLower` and `mouthRollUpper`. */
  | "lipSuckInward"
  /** Bunches and dimples the chin. Projects half onto `mouthShrugLower`. */
  | "chinDimple"
  /** Tenses the cords at the left of the neck. It has no projection: no base channel reaches the neck. */
  | "neckTensionLeft"
  /** Tenses the cords at the right of the neck. It has no projection: no base channel reaches the neck. */
  | "neckTensionRight"
  /** Lifts the tongue's tip. It has no projection: `tongueOut` shows no direction. */
  | "tongueTipUp"
  /** Turns the tongue's tip to the person's left. It has no projection: `tongueOut` shows no direction. */
  | "tongueTipLeft"
  /** Turns the tongue's tip to the person's right. It has no projection: `tongueOut` shows no direction. */
  | "tongueTipRight"
  /** Passes the tongue over the lips, from none at 0 to the whole sweep at 1. Projects half onto `tongueOut`. */
  | "tongueLickSweep";
