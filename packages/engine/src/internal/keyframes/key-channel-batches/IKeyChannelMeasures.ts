import type { KeyChannelRate } from "./KeyChannelRate";
import type { KeyChannelValue } from "./KeyChannelValue";

/** The measures one read evaluated from a channel. */
export interface IKeyChannelMeasures {
  readonly value: KeyChannelValue | undefined;
  readonly outgoing: KeyChannelRate;
  readonly incoming: KeyChannelRate;
}
