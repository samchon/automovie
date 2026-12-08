import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Frames,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { AutoMovieHumanF1Joints } from "../../../generation/AutoMovieHumanF1Joints";
import { AutoMovieHumanF1Landmarks } from "../../../generation/AutoMovieHumanF1Landmarks";
import { humanF1FaceCentresEye } from "../../native-body/f1-face-centres/humanF1FaceCentresEye";
import { humanF1FaceCentresMuzzle } from "../../native-body/f1-face-centres/humanF1FaceCentresMuzzle";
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
    humanF1FaceCentresEye,
    (
      stomion: AutoMovieVector3Tuple,
      cheilion: AutoMovieVector3Tuple,
      headForward: AutoMovieVector3Tuple,
      headRight: AutoMovieVector3Tuple,
    ): IAutoMovieHumanSegmentFrame =>
      humanF1FaceCentresMuzzle(stomion, cheilion, headForward, headRight).frame,
  );
}
