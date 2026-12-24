import type { IAutoMovieResolvedRig } from "@automovie/interface";

/**
 * Whether a link hangs on another one, or is it. What came off hangs on nothing.
 *
 * @param parted The links that came off.
 */
export function carriesLink(
  { links }: IAutoMovieResolvedRig,
  parted: ReadonlySet<number>,
  carrier: number,
  link: number,
): boolean {
  let at: number = link;
  while (at > carrier && !parted.has(at)) at = links[at]!.parent;
  return at === carrier;
}
