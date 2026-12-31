import type { IAutoMovieRouteManner } from "@automovie/interface";

/** A bare placement is fixed. A trailing name binds a site on its owning path. */
export function routeSites(
  from: readonly [string, ...string[]] | null,
  to: readonly [string, ...string[]] | null,
): readonly IAutoMovieRouteManner.ISiteRef[] {
  const a = site(from);
  const b = site(to);
  if (a && b) return [a, b];
  if (a) return [{ ...a, point: 0 }];
  if (b) return [{ ...b, point: 1 }];
  return [];

  function site(path: readonly [string, ...string[]] | null): IAutoMovieRouteManner.ISiteRef | null {
    if (!path || path.length < 2) return null;
    return { thing: [path[0], ...path.slice(1, -1)], site: path[path.length - 1]! };
  }
}
