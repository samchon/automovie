/** A daisy's counts, shares and thicknesses. */
export interface IFlowerProportions {
  /** How far the bloom leans from level toward the front, degrees. */
  tilt: number;

  /** Basal leaves round the stem. */
  leaves: number;

  /** The disc's diameter as a share of the bloom's. */
  disc: number;

  /** The disc's thickness, metres. */
  discThickness: number;

  /** The rays' thickness, metres. */
  rayThickness: number;

  /** The stem's radius, metres. */
  stemRadius: number;

  /** A leaf's thickness, metres. */
  leafThickness: number;

  /** A leaf's width as a share of its length. */
  leafWidth: number;

  /** Where a leaf is widest, as a share of its length. */
  leafWidest: number;

  /** A leaf's rise from level, degrees. */
  leafRise: number;
}
