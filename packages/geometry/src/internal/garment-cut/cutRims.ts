import type { IAutoMovieGarmentRim } from "@automovie/interface";

export function cutRims(
  open: readonly [number, number, string][],
  particle: readonly number[],
): IAutoMovieGarmentRim[] {
  const edges: Map<number, [number, string]> = new Map();
  for (const [a, b, name] of open) {
    const from: number = particle[a]!;
    const to: number = particle[b]!;
    if (!name || from === to || edges.has(from)) throw new RangeError(`Broken opening ${name}`);
    edges.set(from, [to, name]);
  }
  const rims: IAutoMovieGarmentRim[] = [];
  for (const start of edges.keys()) {
    const particles: number[] = [];
    const names: string[] = [];
    let at: number = start;
    do {
      const next: [number, string] | undefined = edges.get(at);
      if (!next) throw new RangeError("An opening is not a closed cycle");
      particles.push(at);
      names.push(next[1]);
      edges.delete(at);
      at = next[0];
    } while (at !== start);
    rims.push({ particles, names });
  }
  return rims;
}
