/** Optional albedo and relief channels for the existing skin bakes. */
export interface IHumanPaintLayers {
  /** Present when the albedo image carries absolute colour over a white base. */
  readonly ink?: {
    readonly token: string;
    /** Compose natural multipliers and local colours in linear light, in place. */
    apply(
      triangle: number,
      weights: readonly [number, number, number],
      rgb: [number, number, number],
    ): void;
  };

  /** Height in metres. The normal map alone uses this channel. */
  readonly relief?: {
    readonly token: string;
    readonly triangles: Uint8Array;
    height(
      triangle: number,
      weights: readonly [number, number, number],
    ): number;
  };
}
