/** Axis-origin speed bound and material breaks; neither is a surface-chord bound. */
export interface IHumanNativeSourceSampling {
  /**
   * Finite positive world millimetres per material millimetre.
   *
   * @exclusiveMinimum 0
   */
  maximumSpeed: number;
  /** Finite ordered source-native path breaks, in material millimetres. */
  materialBreaks: readonly number[];
}
