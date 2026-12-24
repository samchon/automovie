/** What a delivery is written with where the request states no usable value. Each use is told. */
export const EXPORT_FALLBACKS = {
  /** Width over height of a high-definition picture, ITU-R BT.709. */
  aspectRatio: 16 / 9,

  /** Share of a spot's cone that fades. One hundredth keeps a hard edge nearly hard. */
  spotPenumbra: 0.01,
} as const;
