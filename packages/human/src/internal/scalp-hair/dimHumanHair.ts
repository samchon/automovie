/**
 * Share of the light that hair keeps under other hair.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the law by which hair dims the
 *   light round it, and its numbers
 *
 * @param sky Share of the sky's light that reaches it, from zero to one.
 */
export function dimHumanHair(sky: number): number {
  return (0.036 + 0.176 * (sky * sky)) / (0.036 + 0.176);
}
