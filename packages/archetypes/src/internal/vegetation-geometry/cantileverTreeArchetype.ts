/**
 * The load a round cantilever bears at a distance from its root before its root
 * ruptures: the bending stress `32 F x / (pi d^3)` at the root set to the
 * modulus of rupture.
 */
export function cantileverTreeArchetype(
  rupture: number,
  diameter: number,
  distance: number,
): number {
  return (rupture * Math.PI * diameter ** 3) / (32 * distance);
}
