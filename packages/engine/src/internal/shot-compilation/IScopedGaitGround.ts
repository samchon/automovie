import type { IScopedFoot } from "./IScopedFoot";

/**
 * A support window index, its model-ground origin offsets and an eligible foot probe within one window.
 */
export interface IScopedGaitGround {
  window: number;
  low: number;
  high: number;
  foot?: IScopedFoot;
}
