import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * Prepare the helper's palm follow for the channels being read.
 */
export type SupportHelperFollow = (
  channels?: readonly AutoMovieMotionHumanChannel[],
) => SupportHelperRead;

export type SupportHelperRead = (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture;
