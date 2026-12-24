import type { IAutoMovieResolvedLink } from "@automovie/interface";

/**
 * List the links whose joints lie between two links, from the first one on, each
 * with whether the way goes from it to the link that carries it. What carries both
 * is not on the way.
 */
export function linkWay(
  links: readonly Pick<IAutoMovieResolvedLink, "parent">[],
  from: number,
  to: number,
): readonly { readonly link: number; readonly up: boolean }[] {
  const rising: { readonly link: number; readonly up: boolean }[] = [];
  const falling: { readonly link: number; readonly up: boolean }[] = [];
  let [a, b]: [number, number] = [from, to];
  // A parent has a smaller number than what it carries.
  while (a !== b)
    if (a > b) {
      rising.push({ link: a, up: true });
      a = links[a]!.parent;
    } else {
      falling.push({ link: b, up: false });
      b = links[b]!.parent;
    }
  return [...rising, ...falling.reverse()];
}
