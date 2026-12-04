import type {
  AutoMovieEngineMotionKeyChannels,
} from "../../../motion/AutoMovieEngineMotionKeyChannels";

export interface IReadValues<Channel extends AutoMovieEngineMotionKeyChannels.IPreparedChannel> {
  readonly value: ReturnType<Channel["at"]>;
  readonly rate: ReturnType<Channel["rate"]>;
  readonly incomingRate: ReturnType<Channel["rateBefore"]>;
  readonly sample: ReturnType<Channel["sample"]>;
}
