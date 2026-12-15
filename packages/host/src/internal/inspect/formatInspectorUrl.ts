import type { AutoMovieHostInspect } from "../../inspect/AutoMovieHostInspect";

/** Encode inspector request pairs in their existing order. */
export function formatInspectorUrl(
  base: string,
  values: readonly AutoMovieHostInspect.IQueryPair[],
): string {
  const query: string = new URLSearchParams(
    values.map(([key, value]: readonly [string, string]): [string, string] => [
      key,
      value,
    ]),
  ).toString();
  return query === "" ? base : `${base}?${query}`;
}
