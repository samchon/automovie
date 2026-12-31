import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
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
  field: AutoMovieGeometryRigReadingOperations.ReadingPath,
  atoms: readonly ResolvedAtom[],
): (body: number, coordinate: number) => string {
  const inside: readonly ResolvedAtom[] = atoms.filter(({ path }): boolean =>
    field.every((name, index: number): boolean => path[index] === name),
  );
  const momentsAt = (...place: AutoMovieGeometryRigReadingOperations.ReadingPath): readonly number[] => inside.flatMap((
    atom,
  ): readonly number[] =>
    (atom.type === "moment" && place.every((name, index: number): boolean => atom.path[field.length + index] === name) ? [atom.moment] : []));
  const common: readonly unknown[] = [
    pace ?? null,
    overlap ?? null,
    straight ?? null,
    momentsAt("from"),
  ];
  const emptyKey: string = JSON.stringify([common, []]);
  const byBody: Map<number, Map<number, unknown[]>> = new Map();
  for (let i: number = 0; i < inside.length; ++i) {
    const atom: ResolvedAtom = inside[i]!;
    const index: string | number | undefined = atom.path[field.length + 1];
    if (atom.type !== "coordinate" || typeof index !== "number") continue;
    const { later, pace: ownPace, beside = [] } = own[index]!;
    const says: unknown = [
      later ?? 0,
      ownPace ?? null,
      momentsAt("own", index),
      beside.map(({ change, pace: besidePace }) => [change, besidePace ?? null]),
    ];
    const { body, coordinates } = atom.use;
    let byCoord: Map<number, unknown[]> | undefined = byBody.get(body);
    if (byCoord === undefined) {
      byCoord = new Map<number, unknown[]>();
      byBody.set(body, byCoord);
    }
    for (let c: number = 0; c < coordinates.length; ++c) {
      const coord: number = coordinates[c]!;
      let list: unknown[] | undefined = byCoord.get(coord);
      if (list === undefined) {
        list = [says];
        byCoord.set(coord, list);
      } else {
        list.push(says);
      }
    }
  }
  const keyed: Map<number, Map<number, string>> = new Map();
  for (const [body, byCoord] of byBody) {
    const coordKeys: Map<number, string> = new Map<number, string>();
    for (const [coord, list] of byCoord)
      coordKeys.set(coord, JSON.stringify([common, list]));
    keyed.set(body, coordKeys);
  }
  return (body: number, coordinate: number): string =>
    keyed.get(body)?.get(coordinate) ?? emptyKey;
}
