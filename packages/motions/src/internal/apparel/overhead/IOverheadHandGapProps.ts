
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ReadOverheadHandGapTarget } from "./ReadOverheadHandGapTarget";
import type { IOverheadPartnerHandGapProps } from "./IOverheadPartnerHandGapProps";

/**
 * The grip witnesses on the dresser and the recipient's authored frame.
 */
export interface IOverheadHandGapProps {
  body: IAutoMovieMotionHumanBody;
  shapes: readonly IAutoMoviePhysicalShape[];
  wear: IAutoMovieVector3;
  posture: IAutoMovieMotionHumanPosture;
  pose: IAutoMovieResolvedBones;
  side: AutoMovieHumanSide;
  other: AutoMovieHumanSide;
  holding: ReadOverheadHandGapTarget;
  grasping: ReadOverheadHandGapTarget;
  assistingFromEntry?: true;
  assistingFingers?: IAutoMovieMotionHumanPosture["joints"];
  partner: IOverheadPartnerHandGapProps;
}
