import type { IHumanLidLaw } from "./IHumanLidLaw";

/** A channel of one eye's lids. */
export interface IHumanLidChannel {
  /** The channel, with the side of its eye. */
  readonly name: string;

  /** The lid that it carries farther than every other channel does. */
  readonly lid: keyof IHumanLidLaw.IShares;
}
