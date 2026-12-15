import type {
  AutoMovieCoreMotionKeyChannels,
} from "../../../motion/interpolation/AutoMovieCoreMotionKeyChannels";

/** One selection's place: its channel's demand row and the measure it returns. */
export interface IKeyChannelSlot {
  readonly index: number;
  readonly demand: AutoMovieCoreMotionKeyChannels.ReadDemand;
}
