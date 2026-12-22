/**
 * Split a closed rim at its lateral ends into two paths.
 *
 * @param links The two neighbours along the rim of each rim vertex.
 * @param cycle The vertices of one rim.
 * @returns Both paths toward +Z, sharing their first and last vertices.
 */
export function splitHumanOpeningRim(
  positions: ArrayLike<number>, links: ReadonlyMap<number, readonly number[]>, cycle: readonly number[],
): [number[], number[]] {
  const z = (v: number): number => positions[3 * v + 2]!;
  const start: number = cycle.reduce((a, b) => (z(a) < z(b) ? a : b));
  const end: number = cycle.reduce((a, b) => (z(a) > z(b) ? a : b));
  const pair = (v: number): readonly number[] => {
    const ends: readonly number[] = links.get(v)!;
    if (ends.length !== 2) throw new Error("The rim of an opening branches or ends.");
    return ends;
  };
  const path = (next: number): number[] => {
    const arc: number[] = [start, next];
    while (next !== end) {
      if (arc.length >= cycle.length) throw new Error("The rim of an opening is no single loop.");
      const [a, b] = pair(next);
      next = a === arc.at(-2) ? b! : a!;
      arc.push(next);
    }
    return arc;
  };
  const [a, b] = pair(start);
  const paths: [number[], number[]] = [path(a!), path(b!)];
  if (paths[0].length + paths[1].length !== cycle.length + 2)
    throw new Error("The rim of an opening is no single loop.");
  return paths;
}
