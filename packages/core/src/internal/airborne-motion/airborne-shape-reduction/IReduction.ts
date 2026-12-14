import type {
  AutoMovieHumanoidBone,
  IAutoMovieBodyMomentum,
} from "@automovie/interface";

import type { IPosedBody } from "../../body-momentum/IPosedBody";
import type { IBones as IAirborneShapeReductionBones } from "./IBones";
import type { IRates as IAirborneShapeReductionRates } from "./IRates";

/**
 * One model supplies every reader from the same mass snapshot.
 */
export interface IReduction {
  /**
   * The mass-bearing bones.
   */
  bones: readonly AutoMovieHumanoidBone[];

  rates(
    posed: IPosedBody,
    bones: IAirborneShapeReductionBones,
    rates: IAirborneShapeReductionRates,
  ): IAutoMovieBodyMomentum;
  /**
   * The model's rigid parts and mass-weighted centre under resolved bones, in
   * the bones' frame.
   */
  pose(bones: IAirborneShapeReductionBones): IPosedBody;

  /**
   * The momentum of the motion from one posed instant to another `duration`
   * seconds later; its angular part is about the mean of their centres, kg
   * m²/s.
   */
  between(
    before: IPosedBody,
    after: IPosedBody,
    duration: number,
  ): IAutoMovieBodyMomentum;

  /**
   * A posed instant's composite inertia tensor about its centre, kg m², as
   * fresh rows.
   */
  tensor(posed: IPosedBody): number[][];

  /**
   * Throw unless the tensor has a positive scale.
   */
  admit(matrix: number[][]): void;
}
