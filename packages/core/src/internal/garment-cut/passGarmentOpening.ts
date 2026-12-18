import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/**
 * The girth of the widest round section that passes a sewn opening, or `null`
 * when the opening is not one closed rim.
 *
 * Spread on a circle, the rim's chord is nearest the centre at its longest side.
 * A side that takes the share `s` of the length stands at `cos(π s)` of the
 * radius there.
 */
export function passGarmentOpening(
  topology: IAutoMovieGarmentTopology,
  opening: string,
): number | null {
  const named = topology.rims.filter(({ names }) => names.includes(opening));
  const rim = named[0];
  if (named.length !== 1 || !rim!.names.every((name) => name === opening))
    return null;
  const { particles, indices, flat } = topology;
  const next: Map<number, number> = new Map(rim!.particles.map((from, i) =>
    [from, rim!.particles[(i + 1) % rim!.particles.length]!]));
  let total: number = 0;
  let longest: number = 0;
  for (const [i, u] of indices.entries()) {
    const v: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    if (next.get(particles[u]!) !== particles[v]) continue;
    const side: number = Math.hypot(flat[v]!.x - flat[u]!.x, flat[v]!.y - flat[u]!.y);
    total += side;
    longest = Math.max(longest, side);
  }
  return total * Math.cos(Math.PI * longest / total);
}
