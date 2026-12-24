import type { PlainFrame } from "./PlainFrame";

/** The image of a frame. */
export interface IMirroredFrame {
  /** The image. */
  readonly frame: PlainFrame;

  /** Whether its axes were mirrored, so that numbers in them change with it. */
  readonly turned: boolean;
}
