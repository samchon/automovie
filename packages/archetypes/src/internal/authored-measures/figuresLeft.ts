import type { IAutoMovieModelOption } from "@automovie/interface";

/**
 * The options of a choice between published objects, each with the figures the
 * author does not state in their place.
 *
 * @param published The figures of each object by its name.
 * @param stated The author's own values.
 * @returns The options, or `undefined` when the author states every figure and
 *   nothing is left to choose.
 */
export function figuresLeft<Name extends string, D extends string>(
  published: Readonly<Record<Name, Readonly<Partial<Record<D, number>>>>>,
  stated: Readonly<Partial<Record<D, number | undefined>>>,
): Record<Name, Pick<IAutoMovieModelOption<D>, "figures">> | undefined {
  const rows = (Object.keys(published) as Name[]).map((name) => {
    const left = (Object.keys(published[name]) as D[]).filter(
      (key) => stated[key] === undefined,
    );
    return {
      name,
      count: left.length,
      figures: Object.fromEntries(left.map((key) => [key, published[name][key]])) as Partial<Record<D, number>>,
    };
  });
  return rows.every(({ count }) => count === 0)
    ? undefined
    : Object.fromEntries(rows.map(({ name, figures }) => [name, { figures }])) as Record<Name, { figures: Partial<Record<D, number>> }>;
}
