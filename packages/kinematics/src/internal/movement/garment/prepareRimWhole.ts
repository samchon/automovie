import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/**
 * Prepare to tell whether an opening of a cut cloth is still whole.
 *
 * A cut that comes through the edge leaves runs of the opening's own sides with the cut's
 * sides between them. Until the cloth is cut there, the particle that ends one run lies
 * exactly where the one that begins the next run does.
 *
 * @param rims Boundary cycles of the cloth with all its cuts.
 * @returns Whether no cut has come through the opening in a pose.
 */
export function prepareRimWhole(
  rims: IAutoMovieGarmentTopology["rims"],
  opening: string,
): (positions: ArrayLike<number>) => boolean {
  const begins: number[] = [];
  const ends: number[] = [];
  for (const { particles, names } of rims)
    for (const [i, name] of names.entries()) {
      if (name !== opening) continue;
      if (names[(i ||
        names.length) -
        1] !== opening)
        begins.push(particles[i]!);
      const next: number = (i + 1) % names.length;
      if (names[next] !== opening) ends.push(particles[next]!);
    }
  return (positions) => ends.every((end) =>
    begins.some((begin) =>
      [0, 1, 2].every(
        (axis) => positions[3 * end + axis] === positions[3 * begin + axis],
      ),
    ),
  );
}
