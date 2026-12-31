/**
 * Locate a fitting station in its bone interval. Several square tapes
 * can lie near the elbow. Keep the nearest and the first on a tie.
 */
export function locateHumanArmTape(
  tapes: readonly number[] | undefined, place: number, radius: number,
): number {
  let nearest: number = place;
  let distance: number = radius;
  for (const station of tapes ?? []) {
    const gap: number = Math.abs(place - station);
    if (gap < distance) {
      nearest = station;
      distance = gap;
    }
  }
  return nearest;
}
