import type { IHumanFaceMotion } from "../face-motion/IHumanFaceMotion";

/** The keys of one lid in one direction. */
export interface IHumanLidKeyRow {
  /** The channel that carries the lid farthest that way. */
  readonly channel: string;

  readonly lid: keyof IHumanFaceMotion.ILids;

  /** Levels of the channel at the keys, rising to one. */
  readonly levels: readonly number[];
}
