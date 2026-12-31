/**
 * Increasing angular coordinates across the nail from bank to bank,
 * completed on the pulp through turn zero. Exclude both buried anchors.
 */
export function humanNailAngles(turns: readonly number[], skinColumns: number): Float64Array {
  const steps: number = turns.length - 3;
  // Give each bank an integral number of intervals back to the pulp.
  const pulp: number = 2 * Math.ceil(skinColumns / 4);
  const n: number = steps + pulp;
  const offset: number = pulp / 2;
  const angles: Float64Array = new Float64Array(n);
  const low: number = turns[1 + steps]!;
  const high: number = turns[1]!;
  for (let c: number = 0; c <= steps; ++c)
    angles[offset + c] = turns[1 + steps - c]!;
  for (let c: number = 1; c < pulp; ++c)
    angles[(offset + steps + c) % n] = high + (360 + low - high) * c / pulp;
  return angles;
}
