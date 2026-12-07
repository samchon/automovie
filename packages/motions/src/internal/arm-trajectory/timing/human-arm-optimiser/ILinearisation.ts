import type { IIterate as IHumanArmOptimiserIterate } from "./IIterate";
import type { IStep as IHumanArmOptimiserStep } from "./IStep";

/** Geometry and sparse preparation retained while the accepted point stays. */
export interface ILinearisation {
  point: IHumanArmOptimiserIterate;
  solve: (box: number, penalty: number) => IHumanArmOptimiserStep;
}
