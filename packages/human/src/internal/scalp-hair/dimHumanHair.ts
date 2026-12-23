/**
 * Share of the light that hair keeps under other hair, `environment` of
 * `shadeFiber` in Humanoit's src/hair-studio/strand-detail.js at ab8ca9cf (MIT).
 *
 * @param sky Share of the sky's light that reaches it, from zero to one.
 */
export function dimHumanHair(sky: number): number {
  return (0.036 + 0.176 * sky ** 2) / (0.036 + 0.176);
}
