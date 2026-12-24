import type { IHumanLidLaw } from "./IHumanLidLaw";

/** The keys of one lid in one direction. */
export interface IHumanLidKeyRow {
  /** The channel that carries the lid farthest that way. */
  readonly channel: keyof IHumanLidLaw["channels"];

  readonly lid: keyof IHumanLidLaw.IShares;

  /** Levels of the channel at the keys, rising to one. */
  readonly levels: readonly number[];
}
