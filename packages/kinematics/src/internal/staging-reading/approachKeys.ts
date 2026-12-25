import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingApproach,
} from "@automovie/interface";

import type { ResolvedAtom } from "./ResolvedAtom";

/**
 * Tell what an approach says of one coordinate as a text, so that two of them can be
 * compared. Equal moments count as equal, however they are named.
 *
 * @param field Where the approach stands in its statement.
 * @param atoms What the statement names, by `listAtoms`.
 */
export function approachKeys(
  { pace, overlap, straight, own = [] }: AutoMovieResolvedNumbers<IAutoMovieStagingApproach>,
  field: Reading.ReadingPath,
  atoms: readonly ResolvedAtom[],
): (body: number, coordinate: number) => string {
  const inside: readonly ResolvedAtom[] = atoms.filter(({ path }): boolean =>
    field.every((name, index: number): boolean => path[index] === name),
  );
  const momentsAt = (...place: Reading.ReadingPath): readonly number[] => inside.flatMap((
    atom,
  ): readonly number[] =>
    (atom.type === "moment" && place.every((name, index: number): boolean => atom.path[field.length + index] === name) ? [atom.moment] : []));
  const common: readonly unknown[] = [
    pace ?? null,
    overlap ?? null,
    straight ?? null,
    momentsAt("from"),
  ];
  const parts: readonly (readonly [use: Extract<ResolvedAtom, { readonly type: "coordinate" }>["use"], says: unknown])[] = inside.flatMap(
    (atom) => {
      const index: string | number | undefined = atom.path[field.length + 1];
      if (atom.type !== "coordinate" || typeof index !== "number") return [];
      const { later, pace: ownPace, beside = [] } = own[index]!;
      return [
        [atom.use, [later ?? 0, ownPace ?? null, momentsAt("own", index), beside.map((
          { change, pace: besidePace },
        ) => [change, besidePace ?? null])]] as const,
      ];
    },
  );
  return (body: number, coordinate: number): string =>
    JSON.stringify([
      common,
      parts.filter(([use]): boolean => use.body === body && use.coordinates.includes(coordinate)).map(
        ([, says]): unknown => says,
      ),
    ]);
}
