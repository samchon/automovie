import type {
  AutoMovieFacialControlChannel,
  AutoMovieFacialRegion,
} from "@automovie/interface";

import type { IFacialChannelPlace } from "./IFacialChannelPlace";

/** A channel of one region on one side, or on neither. */
function at(
  region: AutoMovieFacialRegion,
  side: IFacialChannelPlace["side"] = null,
): IFacialChannelPlace {
  return { region, side };
}

/**
 * Where every facial channel lies: the region a part's mask names it by, and
 * the side of the person an asymmetry scales it with.
 *
 * A channel that moves the jaw, the mouth or the tongue toward a side is no
 * half of a pair, so it has no side.
 */
export const FACIAL_CHANNEL_LAYOUT: Readonly<
  Record<AutoMovieFacialControlChannel, IFacialChannelPlace>
> = {
  browDownLeft: at("upperFace", "left"),
  browDownRight: at("upperFace", "right"),
  browInnerUp: at("upperFace"),
  browInnerUpLeft: at("upperFace", "left"),
  browInnerUpRight: at("upperFace", "right"),
  browOuterUpLeft: at("upperFace", "left"),
  browOuterUpRight: at("upperFace", "right"),

  eyeBlinkLeft: at("eyes", "left"),
  eyeBlinkRight: at("eyes", "right"),
  eyeDroopLeft: at("eyes", "left"),
  eyeDroopRight: at("eyes", "right"),
  eyeLookDownLeft: at("eyes", "left"),
  eyeLookDownRight: at("eyes", "right"),
  eyeLookInLeft: at("eyes", "left"),
  eyeLookInRight: at("eyes", "right"),
  eyeLookOutLeft: at("eyes", "left"),
  eyeLookOutRight: at("eyes", "right"),
  eyeLookUpLeft: at("eyes", "left"),
  eyeLookUpRight: at("eyes", "right"),
  eyeSquintLeft: at("eyes", "left"),
  eyeSquintRight: at("eyes", "right"),
  eyeWideLeft: at("eyes", "left"),
  eyeWideRight: at("eyes", "right"),

  cheekPuff: at("midFace"),
  cheekSquintLeft: at("midFace", "left"),
  cheekSquintRight: at("midFace", "right"),
  nasolabialDeepenLeft: at("midFace", "left"),
  nasolabialDeepenRight: at("midFace", "right"),
  noseSneerLeft: at("midFace", "left"),
  noseSneerRight: at("midFace", "right"),
  nostrilCompressLeft: at("midFace", "left"),
  nostrilCompressRight: at("midFace", "right"),
  nostrilDilateLeft: at("midFace", "left"),
  nostrilDilateRight: at("midFace", "right"),

  chinDimple: at("lowerFace"),
  lipBiteLower: at("lowerFace"),
  lipBiteUpper: at("lowerFace"),
  lipSuckInward: at("lowerFace"),
  mouthClose: at("lowerFace"),
  mouthDimpleLeft: at("lowerFace", "left"),
  mouthDimpleRight: at("lowerFace", "right"),
  mouthFrownLeft: at("lowerFace", "left"),
  mouthFrownRight: at("lowerFace", "right"),
  mouthFunnel: at("lowerFace"),
  mouthLeft: at("lowerFace"),
  mouthLowerDownLeft: at("lowerFace", "left"),
  mouthLowerDownRight: at("lowerFace", "right"),
  mouthPressLeft: at("lowerFace", "left"),
  mouthPressRight: at("lowerFace", "right"),
  mouthPucker: at("lowerFace"),
  mouthRight: at("lowerFace"),
  mouthRollLower: at("lowerFace"),
  mouthRollUpper: at("lowerFace"),
  mouthShrugLower: at("lowerFace"),
  mouthShrugUpper: at("lowerFace"),
  mouthSmileLeft: at("lowerFace", "left"),
  mouthSmileRight: at("lowerFace", "right"),
  mouthStretchLeft: at("lowerFace", "left"),
  mouthStretchRight: at("lowerFace", "right"),
  mouthUpperUpLeft: at("lowerFace", "left"),
  mouthUpperUpRight: at("lowerFace", "right"),
  neckTensionLeft: at("lowerFace", "left"),
  neckTensionRight: at("lowerFace", "right"),

  jawForward: at("jaw"),
  jawLeft: at("jaw"),
  jawOpen: at("jaw"),
  jawRight: at("jaw"),

  tongueLickSweep: at("tongue"),
  tongueOut: at("tongue"),
  tongueTipLeft: at("tongue"),
  tongueTipRight: at("tongue"),
  tongueTipUp: at("tongue"),
};
