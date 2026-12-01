import type { AutoMovieMotionHumanChannel } from "./AutoMovieMotionHumanChannel";

/**
 * A pure time-local callback naming the channels a write depends on.
 *
 * @param seconds Action-local seconds of the write.
 * @returns The channels whose prior values that write reads.
 */
export type IAutoMovieMotionHumanPrimitiveReadChannels = (
  seconds: number,
) => readonly AutoMovieMotionHumanChannel[];
