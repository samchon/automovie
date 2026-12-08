import type {
  AutoMovieEngineMotionKeyChannels,
} from "../../../motion/AutoMovieEngineMotionKeyChannels";

/** One selection's place: its channel's demand row and the measure it returns. */
export interface IKeyChannelSlot {
  readonly index: number;
  readonly demand: AutoMovieEngineMotionKeyChannels.ReadDemand;
}
