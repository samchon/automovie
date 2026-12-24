import type { ITouchSide } from "./ITouchSide";

/** Two surfaces that meet, neither of which stands for a whole plane. */
export interface ITouchPair {
  /** The one in whose axes the touch is read. */
  readonly under: ITouchSide;

  /** The one that touches it. */
  readonly over: ITouchSide;
}
