/** A span between two neighbouring samples of a baked hinge contact that keeps an error above its tolerance. */
export interface IHumanContactMiss {
  /** The link that the hinge turns. */
  readonly bone: string;

  /** Flexion at the sample before the span, degrees. */
  readonly from: number;

  /** Flexion at the sample after it, degrees. */
  readonly to: number;

  /**
   * Largest deviation in metres from the line between the two samples, measured at
   * interior angles or estimated where contact begins. Other angles remain unknown.
   * `Infinity` means that no angle was sampled between the two knots.
   */
  readonly distance: number;

  /** Greatest distance that the bake allows at a sampled angle, metres. */
  readonly tolerance: number;
}
