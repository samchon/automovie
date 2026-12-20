/** Fan a ring to an apex vertex, oriented by whether the cap is on top. */
export function cap(
  indices: number[],
  ring: readonly number[],
  apex: number,
  top: boolean,
): void {
  for (let i: number = 0; i < ring.length; i++) {
    const current: number = ring[i]!;
    const next: number = ring[(i + 1) % ring.length]!;
    if (top) indices.push(apex, next, current);
    else indices.push(apex, current, next);
  }
}
