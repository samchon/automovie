import type { StagePoleBladePropSection } from "./StagePoleBladePropSection";

/**
 * Adjacent sections and the index of the lower section of the marked edge.
 */
export interface IStagePoleBladePropBlade {
  /**
   * Cross sections from shaft to tip.
   */
  sections: readonly StagePoleBladePropSection[];
  /**
   * First of the two sections defining the main edge mark.
   */
  edge: number;
  /** Edge across the tip after ascending the right side of the outline. */
  tip: number;
  /** Corresponding edge on the descending left side of the outline. */
  rear: number;
}
