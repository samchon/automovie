import type { ILine } from "./ILine";

/**
 * One cell's section at a height: its plan half-planes `a x + b z <= e`.
 */
export interface ISection {
  /**
   * The half-planes whose normal has a horizontal component.
   */
  lines: ILine[];
}
