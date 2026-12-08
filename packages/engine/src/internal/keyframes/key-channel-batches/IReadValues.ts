import type {
  AutoMovieEngineMotionKeyChannels,
} from "../../../motion/AutoMovieEngineMotionKeyChannels";

/** The value, rates and sample a prepared key channel reads at one time. */
export interface IReadValues<
  Channel extends AutoMovieEngineMotionKeyChannels.IPreparedChannel,
> {
  readonly value: ReturnType<Channel["at"]>;
  readonly rate: ReturnType<Channel["rate"]>;
  readonly incomingRate: ReturnType<Channel["rateBefore"]>;
  readonly sample: ReturnType<Channel["sample"]>;
}
