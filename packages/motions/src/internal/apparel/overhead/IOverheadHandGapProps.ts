import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IOverheadPartnerHandGapProps } from "./IOverheadPartnerHandGapProps";
import type { ReadOverheadHandGapTarget } from "./ReadOverheadHandGapTarget";
import type { readOverheadDresser } from "./prepare-human-neck-loop-course/readOverheadDresser";

/**
 * The grip witnesses on the dresser and the recipient's authored frame.
 */
export interface IOverheadHandGapProps {
  body: IAutoMovieMotionHumanBody;
  shapes: readonly IAutoMoviePhysicalShape[];
  wear: IAutoMovieVector3;
  posture: IAutoMovieMotionHumanPosture;
  dresser: ReturnType<typeof readOverheadDresser>;
  side: AutoMovieHumanSide;
  other: AutoMovieHumanSide;
  holding: ReadOverheadHandGapTarget;
  grasping: ReadOverheadHandGapTarget;
  assistingFingers?: IAutoMovieMotionHumanPosture["joints"];
  partner: IOverheadPartnerHandGapProps;
}
