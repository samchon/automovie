import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

/**
 * Numbers of the links whose joints move some frames of a body against others of the same body, or
 * `null` when one of the frames is rigid in no link, so that every joint may.
 *
 * What lies above both moves them together, so only the links between the frames and the
 * one that bears them all count.
 */
export function linksApart(
  { links }: IAutoMovieResolvedRig,
  frames: readonly IAutoMovieResolvedFrame[],
  others: readonly IAutoMovieResolvedFrame[],
): readonly number[] | null {
  const own: readonly number[] | null = linksOf(frames);
  if (own === null) return null;
  // What is rigid in no link is read from all of them, so only the root bears it.
  const chains: readonly (readonly number[])[] = [...own, ...(linksOf(others) ?? [0])].map(
    chainOf,
  );
  const bearer: number = chains[0]?.find((link) => chains.every((chain) => chain.includes(link))) ??
    0;
  return [
    ...new Set(own.map(chainOf).flatMap((chain) => chain.slice(0, chain.indexOf(bearer)))),
  ];

  /** A link and all above it, up to the root. */
  function chainOf(link: number): readonly number[] {
    return link > 0 ? [link, ...chainOf(links[link]!.parent)] : [0];
  }
}

/** The links in which frames are rigid, or `null` when one is rigid in none. */
function linksOf(
  frames: readonly IAutoMovieResolvedFrame[],
): readonly number[] | null {
  const found: number[] = [];
  for (const frame of frames) {
    if (frame.type === "fixed") {
      found.push(frame.link);
      continue;
    }
    // A frame at another second is where it was, whatever the body does now.
    const inner: readonly number[] | null =
      frame.type === "loose" ||
      frame.rule.type === "held" ||
      frame.rule.type === "delayed" ||
      frame.bodies.length > 0
        ? null
        : linksOf(frame.of);
    if (inner === null) return null;
    found.push(...inner);
  }
  return found;
}
