/**
 * Fine grain of the skin by region: the depth of a full furrow of its net, millimetres, and
 * the share of the light that a full hollow takes from the shading of the pores.
 *
 * The depths are those that the drawn grain had. ESTIMATE: a cheek's furrows are finer than a
 * forearm's, which reach 0.03 to 0.06 mm. The tile is filtered as it shrinks, so it takes a
 * part of the difference.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the strength of the normals and the cavity of a cheek at its defaults
 */
export const HUMAN_SKIN_GRAIN: Readonly<Record<"bodyMm" | "faceMm" | "hollow" | "size" | "furrow", number>> = {
  /** Edge of the repeating tile, pixels. */
  size: 1024,
  /** Depth of a full furrow of the wider net, pixels. */
  furrow: 0.165,
  bodyMm: 0.0125,
  faceMm: 0.0102,
  hollow: 0.69,
};
