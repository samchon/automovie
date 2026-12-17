
import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import { humanSegmentFrameWorld } from "../../kinematics/segment-frame/humanSegmentFrameWorld";
import { HUMAN_F1_PLACING_CHAIN } from "../f1-placing/HUMAN_F1_PLACING_CHAIN";

/** The frames of the reference pose: the chain at its own rotations. */
export const HUMAN_F1_PLACEMENT_REFERENCE: IAutoMovieHumanF1Placement.IFrames = humanSegmentFrameWorld(
  HUMAN_F1_PLACING_CHAIN,
  (): undefined => undefined,
);
