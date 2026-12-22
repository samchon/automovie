import type { IHumanScalpSample } from "./IHumanScalpSample";

/** One immutable rest skin and its authored hairline convention. */
export interface IHumanScalpSurface {
  /** Identity of the current shape and hairline binding. */
  readonly generation: object;
  /**
   * Trace a meridian on the actual cranial skin.
   *
   * @param azimuth Radians from anterior +X toward anatomical right +Z.
   * @param fraction Angular share from the hairline (zero) to the crown (one).
   * @returns Figure-space contact and frame, using the frontal tangent at the
   *   pole, or null where an ear stands on the skull and no hair grows.
   */
  readonly sample: (azimuth: number, fraction: number) => IHumanScalpSample | null;
}
