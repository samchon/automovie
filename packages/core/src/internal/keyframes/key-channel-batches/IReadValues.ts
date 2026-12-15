import type {
  AutoMovieCoreMotionKeyChannels,
} from "../../../motion/interpolation/AutoMovieCoreMotionKeyChannels";

/** The value, rates and sample a prepared key channel reads at one time. */
export interface IReadValues<
  Channel extends AutoMovieCoreMotionKeyChannels.IPreparedChannel,
> {
  readonly value: ReturnType<Channel["at"]>;
  readonly rate: ReturnType<Channel["rate"]>;
  readonly incomingRate: ReturnType<Channel["rateBefore"]>;
  readonly sample: ReturnType<Channel["sample"]>;
}
