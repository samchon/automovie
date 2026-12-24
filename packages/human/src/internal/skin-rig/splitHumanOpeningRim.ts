/**
 * Split a closed rim at its lateral ends into two paths.
 *
 * @param links The two neighbours along the rim of each rim vertex.
 * @param cycle The vertices of one rim.
 * @returns Both paths toward +Z, sharing their first and last vertices, or null
 *   for a rim that is no single closed loop.
 */
export function splitHumanOpeningRim(
  positions: ArrayLike<number>, links: ReadonlyMap<number, readonly number[]>, cycle: readonly number[],
): [number[], number[]] | null {
  const z = (v: number): number => positions[3 * v + 2]!;
  const start: number = cycle.reduce((a, b) => (z(a) < z(b) ? a : b));
  const end: number = cycle.reduce((a, b) => (z(a) > z(b) ? a : b));
  // A rim that branches or ends has no two paths.
  if (cycle.some((v) => links.get(v)!.length !== 2)) return null;
  const path = (next: number): number[] => {
    const arc: number[] = [start, next];
    while (next !== end && arc.length < cycle.length) {
      const [a, b] = links.get(next)!;
      next = a === arc.at(-2) ? b! : a!;
      arc.push(next);
    }
    return arc;
  };
  const [a, b] = links.get(start)!;
  const paths: [number[], number[]] = [path(a!), path(b!)];
  // A second loop leaves vertices on neither path.
  return paths.every((arc) => arc.at(-1) === end) && paths[0].length + paths[1].length === cycle.length + 2
    ? paths
    : null;
}
