/** Rotate a cyclic loop so index `start` becomes index 0. */
export function rotateSkinLoop(loop: readonly number[], start: number): number[] {
  const m: number = loop.length;
  const s: number = ((start % m) + m) % m;
  const out: number[] = new Array<number>(m);
  for (let k: number = 0; k < m; ++k) out[k] = loop[(s + k) % m]!;
  return out;
}
