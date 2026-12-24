import type { IAutoMovieGarmentRim } from "@automovie/interface";

/**
 * Join the unsewn edges into cycles. The edge of an overlay is loose on its own
 * piece, so an opening beside it closes along it.
 *
 * @param laid Edges of overlays, each with the overlay's name.
 */
export function cutRims(
  open: readonly [number, number, string][],
  laid: readonly [number, number, string][],
  particle: readonly number[],
): IAutoMovieGarmentRim[] {
  const edges: Map<number, [number, string]> = new Map();
  for (const [a, b, name] of [...open, ...laid]) {
    const from: number = particle[a]!;
    const to: number = particle[b]!;
    if (!name || from === to || edges.has(from))
      throw new RangeError(`Broken opening ${name}`);
    edges.set(from, [to, name]);
  }
  const rims: IAutoMovieGarmentRim[] = [];
  for (const [a] of open) {
    const start: number = particle[a]!;
    if (!edges.has(start)) continue;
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
