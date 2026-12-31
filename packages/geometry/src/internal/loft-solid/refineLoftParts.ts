/**
 * Add parts to the intervals of a loft until flat triangles between the samples stay within a limit of it.
 *
 * Every cell of the loft names what its triangles can miss, as `boundLoftFacets` gives it. A cell
 * beyond the limit divides the direction that misses more. More parts never raise the bound
 * of another cell, so one walk over the cells is enough.
 *
 * @param from Place of the sequence at which the cells begin.
 * @param limit Farthest that a triangle may stray. Without a positive limit the parts stay as they are.
 */
export function refineLoftParts(
  parts: { readonly stations: readonly number[]; readonly phases: readonly number[] },
  bounds: Float64Array,
  from: number,
  limit: number,
): { stations: number[]; phases: number[] } {
  const stations: number[] = [...parts.stations];
  const phases: number[] = [...parts.phases];
  if (limit <= 0) return { stations, phases };
  const m: number = phases.length;
  for (let cell: number = 0; cell < bounds.length / 5; ++cell) {
    const e: number = from + Math.floor(cell / m);
    const j: number = cell % m;
    const at: number = 5 * cell;
    // The twist counts twice, once for each direction.
    const along = (): number =>
      ((bounds[at]! / stations[e]! + bounds[at + 1]! / phases[j]!) / 8 + bounds[at + 3]!) / stations[e]!;
    const round = (): number =>
      ((bounds[at + 2]! / phases[j]! + bounds[at + 1]! / stations[e]!) / 8 + bounds[at + 4]!) / phases[j]!;
    for (let miss: number = along() + round(); miss > limit && miss < Infinity; miss = along() + round()) {
      const more: number = Math.sqrt(miss / limit);
      if (along() >= round()) stations[e] = Math.max(stations[e]! + 1, Math.floor(stations[e]! * more));
      else phases[j] = Math.max(phases[j]! + 1, Math.floor(phases[j]! * more));
    }
  }
  return { stations, phases };
}
