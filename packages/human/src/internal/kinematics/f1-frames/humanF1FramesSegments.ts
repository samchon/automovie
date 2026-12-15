import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Frames,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { AutoMovieHumanF1Joints } from "../../../generation/f1/AutoMovieHumanF1Joints";
import { AutoMovieHumanF1Landmarks } from "../../../generation/f1/AutoMovieHumanF1Landmarks";
import { humanFaceCentresEye } from "../../head/face-centres/humanFaceCentresEye";
import { humanFaceCentresMuzzle } from "../../head/face-centres/humanFaceCentresMuzzle";
import { HUMAN_F1_SEGMENT_FRAME_PARAMS } from "../../native-body/f1/HUMAN_F1_SEGMENT_FRAME_PARAMS";
import type { IHumanSegmentFrameParams } from "../../native-body/segment-frames/IHumanSegmentFrameParams";
import { buildHumanSegmentFrames } from "../../native-body/segment-frames/buildHumanSegmentFrames";

/**
 * Every segment parent-first, in the reference pose, by its ISB/Farkas rule
 * using injectable auricle and breast-root parameters (defaulting to the F1
 * specimen preset).
 *
 * @param J The joint table the rules read; absent, F1's own at the reference pose.
 * @param L The landmark table the rules read; absent, F1's own at the reference pose.
 * @param params Injectable auricle normal and breast origin depth; defaults to `HUMAN_F1_SEGMENT_FRAME_PARAMS`.
 */
export function humanF1FramesSegments(
  J: IAutoMovieHumanF1Frames.IJointLandmarks = AutoMovieHumanF1Joints,
  L: IAutoMovieHumanF1Frames.ILandmarks = AutoMovieHumanF1Landmarks,
  params: IHumanSegmentFrameParams = HUMAN_F1_SEGMENT_FRAME_PARAMS,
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
