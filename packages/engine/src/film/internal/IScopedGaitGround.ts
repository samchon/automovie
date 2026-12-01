import type { IScopedFoot } from "./IScopedFoot";

/*
 * Model-ground origin offsets and an eligible foot probe within one window.
 */
export interface IScopedGaitGround {
  low: number;
  high: number;
  foot?: IScopedFoot;
}
