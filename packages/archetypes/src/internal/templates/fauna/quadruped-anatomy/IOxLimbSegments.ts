import type { IAutoMovieModelDeclaration } from "@automovie/interface";

export interface IOxLimbSegments {
  /**
   * Upper arm, forearm and metacarpal surface-control distances.
   */
  fore: readonly [number, number, number];

  /**
   * Ilium-to-femoral landmark, femoral-to-calcaneal landmark and distal
   * tarsal-to-phalangeal distance.
   */
  hind: readonly [number, number, number];

  /**
   * Axis/atlas region to dorsal neck base, not a measured ox neck.
   */
  neck: number;

  /**
   * The digit of each limb, down to the sole. No study measured it: a tenth of
   * the height at the withers, an estimate, when absent.
   */
  digit?: IAutoMovieModelDeclaration.IExpression<never>;
}
