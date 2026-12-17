import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

/** Hand colliders and their positions in the rest-placed tangle model. */
export interface IOverheadHandDemand {
  readonly wrist: "leftHand" | "rightHand";
  readonly segments: IAutoMovieMotionHumanColliders.ISegment[];
  readonly indices: number[];
}
