import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

/**
 * The greatest sum of joint distances from the root to a site or a link, metres.
 *
 * It is the one length by which everything of a solve is scaled. A body without extent
 * counts as 1, because then no turn moves anything.
 */
export function reachOfRig(
  { rig, links, sites }: IAutoMovieResolvedRig,
): number {
  const { length } = AutoMovieGeometryVector3;
  const ways: number[] = [];
  for (const { parent, joint } of links)
    ways.push(parent < 0 ? 0 : ways[parent]! + length(rig.joints![joint]!.frame.position));
  const reach: number = sites.reduce(
    (most: number, { link }, index: number): number => {
      const { on } = rig.sites![index]!;
      return on.type === "link"
        ? Math.max(most, ways[link]! + length(on.frame.position))
        : most;
    },
    Math.max(...ways),
  );
  return reach > 0 ? reach : 1;
}
