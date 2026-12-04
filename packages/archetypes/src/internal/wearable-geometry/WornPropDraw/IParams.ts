import type { Dimension } from "./Dimension";
import type { Kind } from "./Kind";

/** Saved selector, optional scene ID and finite per-form measurement settings. */
export interface IParams extends Partial<Record<Dimension, number>> {
  /** Selects the physical wearable and its measurement ranges. */
  kind: Kind;

  /** Scene object ID, defaulting to `wearable`. */
  id?: string;
}
