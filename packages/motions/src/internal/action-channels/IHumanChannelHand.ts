/** A hand's claim: the whole hand, and each digit, named or of a whole hand. */
export interface IHumanChannelHand {
  hand: boolean;
  thumb: boolean;
  index: boolean;
  middle: boolean;
  ring: boolean;
  little: boolean;
}
