import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** List the links whose joints lie between two links: from both up to the link that carries both, without it. */
export function walkBetweenLinks(
  { links }: IAutoMovieResolvedRig,
  a: number,
  b: number,
): readonly number[] {
  const way: number[] = [];
  let [one, other]: [number, number] = [a, b];
  while (one !== other)
    if (one > other) {
      way.push(one);
      one = links[one]!.parent;
    } else {
      way.push(other);
      other = links[other]!.parent;
    }
  return way;
}
