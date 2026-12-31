/** An estimated sRGB swatch and roughness of a substance. */
export interface IMatterLook {
  /** Flat sRGB swatch. */
  readonly color: string;
  /** Microfacet roughness from 0 for a mirror to 1 for a matt surface. */
  readonly roughness: number;
  /** Opacity from 0 to 1; opaque when absent. */
  readonly opacity?: number;
  /** Every row is an estimate by eye, never a measurement. */
  readonly estimate: true;
}
