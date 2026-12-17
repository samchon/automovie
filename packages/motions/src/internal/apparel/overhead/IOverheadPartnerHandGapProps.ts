import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/** The `partner` of `IOverheadHandGapProps`. */
export interface IOverheadPartnerHandGapProps {
  body: IAutoMovieMotionHumanBody;
  upper: readonly IAutoMovieMotionHumanColliders.ISegment[];
  bones: IAutoMovieResolvedBones;
}
