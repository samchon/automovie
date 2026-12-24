import type { IAutoMovieModelPublication } from "@automovie/interface";

import type { IArchetypePromise } from "../IArchetypePromise";

/**
 * Turn a promise with `each` into one promise for every part of its group, by
 * the id its declaration gives it: a part of several forms counts once.
 *
 * A promise without `each` is returned as it is. A group that is empty gives a
 * promise that names a part no model has, so that `keep` reports it.
 */
export function expandArchetypePromise(
  model: IAutoMovieModelPublication.IRest,
  promise: IArchetypePromise,
): IArchetypePromise[] {
  const { each, ...rest }: IArchetypePromise = promise;
  if (each === undefined) return [promise];
  const group: string[] = [...new Set(model.parts.map(({ id, name }) => name ?? id))]
    .filter((name: string): boolean => name.startsWith(each))
    .sort((a: string, b: string): number =>
      a.localeCompare(b, "en", { numeric: true }),
    );
  if (group.length === 0)
    return [{ ...rest, name: `${promise.name} [no part "${each}…"]`, read: { type: "extent", parts: [`${each}…`], along: "y" } }];
  const chained: boolean = usesNext(rest);
  return group
    .filter((_: string, index: number): boolean => !chained || index + 1 < group.length)
    .map(
      (id: string, index: number): IArchetypePromise =>
        substitute(
          { ...rest, name: `${promise.name} [${id}]` },
          id,
          group[index + 1] ?? "",
        ) as IArchetypePromise,
    );
}

function usesNext(value: unknown): boolean {
  if (value === "$next") return true;
  if (Array.isArray(value)) return value.some(usesNext);
  if (typeof value === "object" && value !== null)
    return Object.values(value).some(usesNext);
  return false;
}

function substitute(value: unknown, part: string, next: string): unknown {
  if (value === "$") return part;
  if (value === "$next") return next;
  if (Array.isArray(value))
    return value.map((one: unknown): unknown => substitute(one, part, next));
  if (typeof value === "object" && value !== null)
    return Object.fromEntries(
      Object.entries(value).map(([key, one]): [string, unknown] => [
        key,
        substitute(one, part, next),
      ]),
    );
  return value;
}
