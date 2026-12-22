import type {
  AutoMovieArkitChannel,
  AutoMovieFacialControlChannel,
} from "@automovie/interface";

/**
 * How a face with only ARKit's 52 channels plays each addition.
 *
 * The factors are authored choices, stated at each channel of
 * `AutoMovieFacialControlChannel`: a channel split in two halves its parent, a
 * hanging lid covers half the eye, and a muscle the 52 do not have borrows a
 * small share of its neighbour. An empty row has no neighbour that would show
 * the same act.
 */
export const FACIAL_CHANNEL_PROJECTION: Readonly<
  Record<
    Exclude<AutoMovieFacialControlChannel, AutoMovieArkitChannel>,
    readonly (readonly [AutoMovieArkitChannel, number])[]
  >
> = {
  browInnerUpLeft: [["browInnerUp", 0.5]],
  browInnerUpRight: [["browInnerUp", 0.5]],
  eyeDroopLeft: [["eyeBlinkLeft", 0.5]],
  eyeDroopRight: [["eyeBlinkRight", 0.5]],
  nostrilDilateLeft: [["noseSneerLeft", 0.25]],
  nostrilDilateRight: [["noseSneerRight", 0.25]],
  nostrilCompressLeft: [],
  nostrilCompressRight: [],
  nasolabialDeepenLeft: [["mouthUpperUpLeft", 0.25]],
  nasolabialDeepenRight: [["mouthUpperUpRight", 0.25]],
  lipBiteLower: [["mouthRollLower", 1]],
  lipBiteUpper: [["mouthRollUpper", 1]],
  lipSuckInward: [
    ["mouthRollLower", 1],
    ["mouthRollUpper", 1],
  ],
  chinDimple: [["mouthShrugLower", 0.5]],
  neckTensionLeft: [],
  neckTensionRight: [],
  tongueTipUp: [],
  tongueTipLeft: [],
  tongueTipRight: [],
  tongueLickSweep: [["tongueOut", 0.5]],
};
