import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import type {
  IAutoMovieHumanF1Placement,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1Placement";
import { humanSegmentFrameWorld } from "../segment-frame/humanSegmentFrameWorld";
import { humanF1FramesJoints } from "./humanF1FramesJoints";

/** The frames for a pose given as one rotation per joint by segment name; a joint the pose leaves undefined keeps its reference rotation. */
export function humanF1FramesWorld(
  pose: IAutoMovieHumanF1Placement.IPose,
): Map<string, IAutoMovieHumanSegmentFrame> {
  return humanSegmentFrameWorld(humanF1FramesJoints(), pose);
}
