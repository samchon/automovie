/**
 * Build invariant outward triangle indices for `surfaceCount` closed revolved spine
 * surfaces, each consisting of a seat vertex, `rings - 1` horizontal rings of `corners`
 * radial vertices, and a terminal tip vertex.
 *
 * Each surface occupies `2 + (rings - 1) * corners` vertices and `2 * (rings - 1) * corners`
 * triangles (`6 * (rings - 1) * corners` indices).
 *
 * @param surfaceCount Number of identically indexed closed surfaces (>= 0).
 * @param rings Total ring stations including the terminal tip (>= 2).
 * @param corners Radial subdivisions per ring (>= 3).
 * @returns Flat triangle index array with outward counterclockwise winding.
 */
export function buildRevolvedSpineIndices(
  surfaceCount: number,
  rings: number,
  corners: number,
): number[] {
  if (surfaceCount < 0 || rings < 2 || corners < 3) {
    throw new RangeError(
      "Revolved spine indices require surfaceCount >= 0, rings >= 2 and corners >= 3.",
    );
  }
  const innerRings: number = rings - 1;
  const verticesPerSurface: number = 2 + innerRings * corners;
  const indicesPerSurface: number = corners * (6 + (innerRings - 1) * 6);
  const indices: number[] = new Array<number>(surfaceCount * indicesPerSurface);
  let cursor: number = 0;
  for (let s: number = 0; s < surfaceCount; ++s) {
    const base: number = s * verticesPerSurface;
    const last: number = base + 1 + innerRings * corners;
    for (let i: number = 0; i < innerRings; ++i) {
      const rowStart: number = base + 1 + i * corners;
      for (let j: number = 0; j < corners; ++j) {
        const here: number = rowStart + j;
        const next: number = rowStart + ((j + 1) % corners);
        if (i === 0) {
          indices[cursor++] = base;
          indices[cursor++] = here;
          indices[cursor++] = next;
        }
        if (i === innerRings - 1) {
          indices[cursor++] = here;
          indices[cursor++] = last;
          indices[cursor++] = next;
        } else {
          indices[cursor++] = here;
          indices[cursor++] = here + corners;
          indices[cursor++] = next;
          indices[cursor++] = next;
          indices[cursor++] = here + corners;
          indices[cursor++] = next + corners;
        }
      }
    }
  }
  return indices;
}
