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
}
