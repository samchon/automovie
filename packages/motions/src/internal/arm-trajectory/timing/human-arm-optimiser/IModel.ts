import type { IStep as IHumanArmOptimiserStep } from "./IStep";

/**
 * One linearisation as the loop's model, and its solution inside a box.
 */
export interface IModel {
  state: undefined;
  solve: (box: number) => IHumanArmOptimiserStep;
}
