export function cantileverTreeArchetype(
  rupture: number,
  diameter: number,
  distance: number,
): number {
  return (rupture * Math.PI * diameter ** 3) / (32 * distance);
}
