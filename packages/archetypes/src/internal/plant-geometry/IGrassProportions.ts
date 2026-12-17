/** A bunchgrass clump's counts, shares and thicknesses. */
export interface IGrassProportions {
  /** Leaf blades in the clump. */
  blades: number;

  /** A blade's lean from upright, degrees. */
  bladeLean: number;

  /** A blade's thickness, metres. */
  bladeThickness: number;

  /** Flowering culms in the clump. */
  culms: number;

  /** The first culm's bearing from `+Z` toward `+X`, degrees. */
  culmBearing: number;

  /** A culm's radius, metres. */
  culmRadius: number;

  /** The crown's width as a share of the clump's. */
  crown: number;

  /** The raceme's share of a culm. */
  raceme: number;
}
