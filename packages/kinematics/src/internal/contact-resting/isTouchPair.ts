import type { IAutoMovieResolvedFrameFixed } from "@automovie/interface";

type IPart = Pick<IAutoMovieResolvedFrameFixed, "body" | "link">;

/** A contact belongs to its two links in either order, whatever their sites. */
export function isTouchPair(
  pair: { readonly a: IPart; readonly b: IPart },
  a: IPart,
  b: IPart,
): boolean {
  function isSame(one: IPart, other: IPart): boolean {
    return one.body === other.body && one.link === other.link;
  }
  return (isSame(pair.a, a) &&
    isSame(pair.b, b)) ||
    (isSame(pair.a, b) &&
    isSame(pair.b, a));
}
