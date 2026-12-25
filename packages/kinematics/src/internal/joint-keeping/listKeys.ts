import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/**
 * List what a row of keys wants, in the order of its fields. Any other statement gives an
 * empty list.
 *
 * Its moments are those of its keys alone, and its coordinates stand in the order of the
 * values.
 */
export function listKeys(
  { statement, moments, coordinates }: IAutoMovieResolvedStatement,
): readonly IKeyValue[] {
  if (statement.type !== "keys") return [];
  let next: number = 0;
  return statement.keys.flatMap(({ values }, key) =>
    values.map(
      ({ value, rate }): IKeyValue => ({
        moment: moments[key]!,
        use: coordinates[next++]!,
        value,
        rate: rate ?? null,
      }),
    ),
  );
}

/** One value that a row of keys wants. */
interface IKeyValue {
  /** Number of the moment at which it is wanted. */
  readonly moment: number;

  /** The coordinates that make it up together. */
  readonly use: IAutoMovieResolvedCoordinateUse;

  /** The value of all of them. */
  readonly value: number;

  /** Its rate per second, or `null` when none is stated. */
  readonly rate: number | null;
}
