import type { AutoMovieMotionHumanChannel } from "@automovie/interface";

import type { SupportHelperRead } from "./SupportHelperRead";

/**
 * Prepare the helper's palm follow for the channels being read.
 */
export type SupportHelperFollow = (
  channels?: readonly AutoMovieMotionHumanChannel[],
) => SupportHelperRead;
