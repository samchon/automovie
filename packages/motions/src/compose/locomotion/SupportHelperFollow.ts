import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * A helper's posture at an action second with its palm kept on the rising
 * person's displayed palm.
 */
export type SupportHelperFollow = (
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
  channels?: readonly AutoMovieMotionHumanChannel[],
) => IAutoMovieMotionHumanPosture;
