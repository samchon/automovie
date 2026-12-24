/** What a delivery is written with where the request states no usable value. Each use is told. */
export const EXPORT_FALLBACKS = {
  /** Width over height of a high-definition picture, ITU-R BT.709. */
  aspectRatio: 16 / 9,

  /** Share of a spot's cone that fades. One hundredth keeps a hard edge nearly hard. */
  spotPenumbra: 0.01,

  /**
   * Metres between a drawn point and its source. A person who fills the height of a
   * 2160-line picture stands about 0.8 mm to a line, and this is below that.
   */
  surfaceTolerance: 0.0005,
} as const;
