export interface IOxLimbSegments {
  /**
   * That cohort's withers height, used only to normalize its control lengths.
   */
  withers: number;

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
}
