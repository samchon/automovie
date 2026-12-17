import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanFaceCentresEye } from "../../head/face-centres/humanFaceCentresEye";
import { humanFaceCentresMuzzle } from "../../head/face-centres/humanFaceCentresMuzzle";
import type {
  IAutoMovieHumanF1Frames,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1Frames";
import type { IHumanSegmentFrameParams } from "../../native-body/segment-frames/IHumanSegmentFrameParams";
import { buildHumanSegmentFrames } from "../../native-body/segment-frames/buildHumanSegmentFrames";

/**
 * Build parent-first frames from one person's joints, landmarks, auricle
 * normal and breast origin depth in the same reference pose.
 */
export function humanF1FramesSegments(
  J: IAutoMovieHumanF1Frames.IJointLandmarks,
  L: IAutoMovieHumanF1Frames.ILandmarks,
  params: IHumanSegmentFrameParams,
): IAutoMovieHumanF1Frames.ISegment[] {
  return buildHumanSegmentFrames(
    J,
    L,
    params,
    humanFaceCentresEye,
    (
      stomion: AutoMovieVector3Tuple,
      cheilion: AutoMovieVector3Tuple,
      headForward: AutoMovieVector3Tuple,
      headRight: AutoMovieVector3Tuple,
    ): IAutoMovieHumanSegmentFrame =>
      humanFaceCentresMuzzle(stomion, cheilion, headForward, headRight).frame,
  );
}
