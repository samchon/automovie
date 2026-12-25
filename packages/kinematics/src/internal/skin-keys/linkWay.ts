import type { IAutoMovieResolvedLink } from "@automovie/interface";

/**
 * List the links whose joints lie between two links, from the first one on. What carries
 * both is not on the way.
 */
export function linkWay(
  links: readonly Pick<IAutoMovieResolvedLink, "parent">[],
  from: number,
  to: number,
): readonly number[] {
  const rising: number[] = [];
  const falling: number[] = [];
  let [a, b]: [number, number] = [from, to];
  // A parent has a smaller number than what it carries.
  while (a !== b)
    if (a > b) {
      rising.push(a);
      a = links[a]!.parent;
    } else {
      falling.push(b);
      b = links[b]!.parent;
    }
  return [...rising, ...falling.reverse()];
}
