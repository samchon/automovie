import type { IHumanScalpSample } from "../hair-surface/IHumanScalpSample";

/** One follicle address of the swept sampling and its contact on the skin. */
export interface IHumanScalpSite {
  /** Radians from anterior +X toward the wearer's right +Z. */
  readonly azimuth: number;

  /** Polar angle of the root's ray from +Y, radians. */
  readonly polar: number;

  /** Polar share of the hairline extent, zero at the crown. */
  readonly radius: number;

  /** Contact on the skin, which a surface may reuse on its next read. */
  readonly sample: IHumanScalpSample;
}
