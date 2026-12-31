/**
 * Where a load hangs on a rope of 8 m that weighs nothing beside it, with the middle between the holds as origin.
 *
 * The rope is tight on both sides of the load. So the distances from the load to the holds add up to 8 m, and
 * every place lies on an ellipse with the holds as its foci, 4 m long to each side and `depth` deep.
 *
 * @param depth Metres by which the load hangs below the holds in the middle.
 * @param at Metres of rope from the first hold to the load.
 */
export function ropeSpot(depth: number, at: number): { readonly y: number; readonly z: number } {
  // The holds are at -hold and hold: at² - (8 - at)² = (z + hold)² - (z - hold)² = 4 z hold.
  const hold: number = Math.sqrt(16 - depth * depth);
  const z: number = (4 * (at - 4)) / hold;
  return { y: -depth * Math.sqrt(1 - (z * z) / 16), z };
}
