import type { IIterate as IHumanArmOptimiserIterate } from "./IIterate";
import type { IReading } from "./IReading";
import type { IStep as IHumanArmOptimiserStep } from "./IStep";

/** Geometry and sparse preparation retained while the accepted point stays. */
export interface ILinearisation {
  point: IHumanArmOptimiserIterate;
  reading: IReading;
  solve: (box: number, penalty: number) => IHumanArmOptimiserStep;
}
