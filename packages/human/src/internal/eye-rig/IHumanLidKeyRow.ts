import type { IHumanFaceMotion } from "../face-motion/IHumanFaceMotion";

/** The keys of one lid in one direction. */
export interface IHumanLidKeyRow {
  /** The channel that carries the lid farthest that way. */
  readonly channel: string;

  readonly lid: keyof IHumanFaceMotion.ILids;

  /** Increasing strengths up to full strength or the lid's stop, whichever comes first. */
  readonly levels: readonly number[];
}
