import type { IAutoMovieGarmentRim } from "@automovie/interface";

/**
 * List the particles along an opening in the direction of its rim. A whole rim
 * keeps its own start, and a part of one starts where the opening's name does.
 */
export function cutChain(
  site: string,
  opening: string,
  rims: readonly IAutoMovieGarmentRim[],
): readonly number[] {
  const found: (readonly number[])[] = [];
  for (const { names, particles } of rims) {
    const count: number = names.length;
    if (names.every((name) => name === opening)) {
      found.push(particles);
      continue;
    }
    for (let i: number = 0; i < count; ++i) {
      if (names[i] !== opening || names[(i + count -
        1) %
        count] === opening)
        continue;
      const chain: number[] = [particles[i]!];
      for (let j: number = i; names[j %
        count] === opening; ++j)
        chain.push(particles[(j + 1) % count]!);
      found.push(chain);
    }
  }
  if (found.length !== 1)
    throw new RangeError(`Opening ${opening} of site ${site} lies in ${found.length} separate parts`);
  return found[0]!;
}
