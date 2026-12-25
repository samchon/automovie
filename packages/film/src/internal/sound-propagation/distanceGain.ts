/**
 * Level of a sound at a distance over its level at the reference distance.
 * The pressure of a point source falls as one over the distance, 6 dB for each
 * doubling. A listener nearer than the reference hears the reference level.
 *
 * Steam Audio b93101c9dc1c core/src/core/distance_attenuation.cpp uses the
 * same law with the same reference of one metre.
 *
 * @reference [Steam Audio](https://github.com/ValveSoftware/steam-audio): the
 * attenuation by distance
 */
export function distanceGain(metres: number, reference: number = 1): number {
  return reference / Math.max(metres, reference);
}
