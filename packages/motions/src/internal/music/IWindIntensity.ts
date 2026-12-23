import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

import type { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";

/** How the body plays with the phrase, from a held-back tone to a solo. */
export interface IWindIntensity {
  /** What a breath lifts, in added clinical degrees. */
  readonly breath: IAutoMovieMotionHumanPose.Angles;

  /** What moves on the beat. */
  readonly moves: readonly Groove.IMove[];
}
