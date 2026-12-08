import type { WornPropDrawDimension } from "./WornPropDrawDimension";
import type { WornPropDrawKind } from "./WornPropDrawKind";

/** Saved selector, optional scene ID and finite per-form measurement settings. */
export interface IWornPropDrawParams extends Partial<Record<WornPropDrawDimension, number>> {
  /** Selects the physical wearable and its measurement ranges. */
  kind: WornPropDrawKind;

  /** Scene object ID, defaulting to `wearable`. */
  id?: string;
}
