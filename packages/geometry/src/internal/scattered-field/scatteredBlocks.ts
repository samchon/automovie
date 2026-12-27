/**
 * Exclusive row ends of independent diagonal blocks, in the declared order.
 * A gap of one reach along any coordinate separates two sets of places.
 * Keep interleaved sets together so elimination sees every pivot in order.
 */
export function scatteredBlocks(
  places: readonly (readonly number[])[],
  reach: number,
): number[] {
  if (!places.length) return [];
  const cuts = new Uint8Array(places.length);
  for (let axis = 0; axis < places[0]!.length; ++axis) {
    const low = new Float64Array(places.length);
    const high = new Float64Array(places.length);
    let min = Infinity;
    let max = -Infinity;
    for (let i = places.length - 1; i >= 0; --i) {
      const x = places[i]![axis]!;
      min = Math.min(min, x);
      max = Math.max(max, x);
      low[i] = min;
      high[i] = max;
    }
    min = Infinity;
    max = -Infinity;
    for (let i = 0; i + 1 < places.length; ++i) {
      const x = places[i]![axis]!;
      min = Math.min(min, x);
      max = Math.max(max, x);
      if (low[i + 1]! - max >= reach || min - high[i + 1]! >= reach)
        cuts[i] = 1;
    }
  }
  const ends: number[] = [];
  cuts.forEach((cut, i) => {
    if (cut) ends.push(i + 1);
  });
  ends.push(places.length);
  return ends;
}
