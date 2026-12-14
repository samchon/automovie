import type { CompiledKeyChannel } from "./CompiledKeyChannel";

/** The measures one read evaluates from a selected channel. */
export interface IKeyChannelDemand {
  readonly reader: CompiledKeyChannel;
  value: boolean;
  outgoing: boolean;
  incoming: boolean;
}
