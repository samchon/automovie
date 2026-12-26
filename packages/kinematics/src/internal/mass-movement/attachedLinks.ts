import type { IAutoMovieResolvedRig } from "@automovie/interface";

/**
 * Mark the links that still hang from the root, or return null when none came off.
 *
 * A parent precedes all its children, including those behind a massless joint.
 */
export function attachedLinks(
  { links }: IAutoMovieResolvedRig,
  parted: ReadonlySet<number>,
): Uint8Array | null {
  if (!parted.size) return null;
  const attached: Uint8Array = new Uint8Array(links.length);
  attached[0] = 1;
  for (let link: number = 1; link < links.length; ++link)
    if (!parted.has(link)) attached[link] = attached[links[link]!.parent]!;
  return attached;
}
