import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** A link and all links above it, the root last. */
export function linkChain(
  rig: IAutoMovieResolvedRig,
  link: number,
): readonly number[] {
  const chain: number[] = [];
  for (let one: number = link; one >= 0; one = rig.links[one]!.parent)
    chain.push(one);
  return chain;
}
