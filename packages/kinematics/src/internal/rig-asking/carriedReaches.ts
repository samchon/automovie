import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

/**
 * How far from the origin of each link the joints and sites that it carries can be, metres.
 *
 * It is the greatest sum of the distances between joints on the way there, so it holds in every pose
 * and hangs on the rig alone.
 */
export function carriedReaches(
  { links, sites, rig }: Pick<IAutoMovieResolvedRig, "links" | "sites" | "rig">,
): Float64Array {
  const { length } = AutoMovieGeometryVector3;
  const distances: Float64Array = new Float64Array(links.length);
  links.forEach(({ parent, joint }, link): void => {
    if (parent !== -1)
      distances[link] = distances[parent]! + length(rig.joints![joint]!.frame.position);
  });
  const farthest: Float64Array = distances.slice();
  sites.forEach(({ link }, number): void => {
    const { on } = rig.sites![number]!;
    if (link !== -1 && on.type === "link")
      farthest[link] = Math.max(farthest[link]!, distances[link]! + length(on.frame.position));
  });
  // A link comes behind the one that carries it.
  for (let link: number = links.length - 1; link > 0; --link) {
    const { parent } = links[link]!;
    if (parent !== -1)
      farthest[parent] = Math.max(farthest[parent]!, farthest[link]!);
  }
  return farthest.map((far, link) => far - distances[link]!);
}
