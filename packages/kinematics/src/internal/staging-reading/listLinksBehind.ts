import type { IAutoMovieResolvedLink } from "@automovie/interface";

/**
 * List the links behind one link up to another, outward.
 *
 * @returns `null` when `to` does not hang on `from`.
 */
export function listLinksBehind(
  links: readonly IAutoMovieResolvedLink[],
  from: number,
  to: number,
): readonly number[] | null {
  const way: number[] = [];
  let at: number = to;
  for (; at > from; at = links[at]!.parent) way.push(at);
  return at === from ? way.reverse() : null;
}
