import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
} from "@automovie/interface";

import type { PrepareWalkPostureRead as ReadPosture } from "./PrepareWalkPostureRead";

/**
 * A stepping take's posture at a second, for the legs and the channels asked.
 */
export type PrepareWalkPosturePrepare = (
  legs?: readonly AutoMovieHumanSide[],
  channels?: readonly AutoMovieMotionHumanChannel[],
) => ReadPosture;
