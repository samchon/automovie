import type { IHumanFaceMotion } from "../face-motion/IHumanFaceMotion";

/** A channel of one eye's lids. */
export interface IHumanLidChannel {
  /** The channel, with the side of its eye. */
  readonly name: string;

  /** The lid that it carries farther than every other channel does. */
  readonly lid: keyof IHumanFaceMotion.ILids;

  /** The channel of the same eye before which it gives way. */
  readonly yields?: string;
}
