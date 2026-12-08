/**
 * Return the peak of {@link prepareCarriedAcceleration} divided by its
 * squared finite duration.
 *
 * The peak occurs two fifths of the way through the carry.
 */
export function carriedAccelerationPeak(): number {
  return 54 / 3125;
}
