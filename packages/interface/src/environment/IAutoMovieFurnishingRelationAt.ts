import type { IAutoMovieFurnishingPoint } from "./IAutoMovieFurnishingPoint";

/** The existing absolute placement, with the underside on the floor. */
export interface IAutoMovieFurnishingRelationAt {
  /** Discriminator. */
  readonly kind: "at";

  /** Room-frame X and Z in metres of the model origin. */
  readonly at: IAutoMovieFurnishingPoint;

  /** Turn about +Y in degrees. The default is zero. */
  readonly heading?: number;
}
