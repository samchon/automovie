/** Fill each bone's four articulation components with the identity. */
export function createIdentityArticulations(count: number): Float64Array {
  const rows: Float64Array = new Float64Array(4 * count);
  for (let index: number = 0; index < count; ++index) rows[4 * index + 3] = 1;
  return rows;
}
