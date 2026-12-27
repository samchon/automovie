import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The prisms between two sections, one for each triangle of their faces.
 *
 * Every face is cut from its earliest corner and every triangle lists its corners in rising
 * order, so two prisms side by side cut the quad between them alike. `turned` says that the
 * corners of a prism run against those of its face.
 */
export function stretchPrisms(
  before: readonly IAutoMovieVector3[],
  after: readonly IAutoMovieVector3[],
  face: readonly number[],
): readonly { readonly points: readonly IAutoMovieVector3[]; readonly turned: boolean }[] {
  const first: number = face.indexOf(Math.min(...face));
  return Array.from({ length: face.length - 2 }, (_, k) => {
    const [a, b, c] = [0, k + 1, k + 2].map(
      (i) => face[(first + i) % face.length]!,
    );
    const turned: boolean = b! > c!;
    const corners: readonly number[] = turned ? [a!, c!, b!] : [a!, b!, c!];
    return {
      points: [
        ...corners.map((i) => before[i]!),
        ...corners.map((i) => after[i]!),
      ],
      turned,
    };
  });
}
