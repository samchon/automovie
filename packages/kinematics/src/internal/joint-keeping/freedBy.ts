import type { IAutoMovieResolvedStaging } from "@automovie/interface";

/**
 * Tell which coordinates some bases let move away from what they state.
 *
 * A base without a list lets go all. One with a list keeps every other coordinate of its
 * body, unless a second base states that coordinate and lets it go.
 *
 * @param bases Numbers of the bases that hold at the second in question.
 */
export function freedBy(
  staging: IAutoMovieResolvedStaging,
  bases: readonly number[],
): (body: number, coordinate: number) => boolean {
  const rights: readonly IRights[] = bases.flatMap((
    number,
  ): readonly IRights[] => {
    const { statement, bodies, coordinates } = staging.statements[number]!;
    if (statement.type !== "base") return [];
    // The coordinates of the keys come first, then those that the correction names.
    const count: number = statement.keys.reduce((sum, key) => sum + key.values.length, 0);
    const named = (from: number, to: number): ReadonlySet<number> =>
      new Set(coordinates.slice(from, to).flatMap((use) => [...use.coordinates]));
    const by: readonly unknown[] | undefined = statement.correction?.by;
    return [
      { body: bodies[0]!, states: named(0, count), lets: by === undefined ? null : named(count, count + by.length) },
    ];
  });
  return (body, coordinate) => {
    const own: readonly IRights[] = rights.filter((one) => one.body === body);
    const lets = (one: IRights): boolean => one.lets === null ||
      one.lets.has(coordinate);
    return own.every(
      (one) => lets(one) || own.some((other) => other !== one && other.states.has(coordinate) && lets(other)),
    );
  };
}

/** The coordinates that one base states and those that it lets a correction move. */
interface IRights {
  readonly body: number;
  readonly states: ReadonlySet<number>;
  /** `null` when it lets go all of them. */
  readonly lets: ReadonlySet<number> | null;
}
