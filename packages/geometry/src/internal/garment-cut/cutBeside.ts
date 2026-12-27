import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/** Name the third corner of the face along each piece of a closed chain of particles, or `null` where none lies along it. */
export function cutBeside(
  chain: readonly number[],
  { particles, indices }: Pick<IAutoMovieGarmentTopology, "particles" | "indices">,
): readonly (number | null)[] {
  /** The place in the chain of each of its particles. */
  const places: ReadonlyMap<number, number> = new Map(
    chain.map((particle, place) => [particle, place]),
  );
  const beside: (number | null)[] = chain.map(() => null);
  for (let face: number = 0; face < indices.length; face += 3)
    for (let corner: number = 0; corner < 3; ++corner) {
      // The cloth lies to the left of the chain, as its face lies to the left of its own edges.
      const from: number | undefined = places.get(
        particles[indices[face + corner]!]!,
      );
      if (
        from === undefined ||
        particles[indices[face +
        ((corner +
        1) %
        3)]!] !== chain[(from +
        1) %
        chain.length]
      )
        continue;
      beside[from] = particles[indices[face + ((corner + 2) % 3)]!]!;
    }
  return beside;
}
