/** Symmetric ear attachment measurements and retained geometric assumptions. */
export interface IHumanTragionFrame {
  /** Lateral tragion coordinate in calibration mm. */
  readonly halfBreadth: number;

  /** Only an observed breadth constrains the original scalp section. */
  readonly measuredBreadth: boolean;

  /** Squared t-n chord projected into the sagittal plane, calibration mm². */
  readonly sagittalSquared: number;

  /** Prior fraction of the tragion-to-nasion forward run locating zygion. */
  readonly arch: number;
}
