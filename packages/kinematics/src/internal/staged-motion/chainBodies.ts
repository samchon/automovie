import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { IBodyCurves } from "./IBodyCurves";
import type { IBoundChain } from "./IBoundChain";
import type { IHeldSpan } from "./IHeldSpan";
import { unrollCurve } from "./unrollCurve";

/** Prepare the bodies of a span for its bounds. */
export function chainBodies(
  motion: IAutoMovieStagedMotion,
  { chain, interval }: IHeldSpan,
): readonly IBoundChain[] {
  return chain.map((written, index) => {
    const { rig } = motion.bodies[written.body]!;
    const next: IBodyCurves | undefined = chain[index + 1];
    return {
      rig,
      links: next ? wayTo(rig, next.link) : rig.links.map((_, link) => link),
      curves: {
        ...written,
        place: unrollCurve(written.place, interval),
        attitude: unrollCurve(written.attitude, interval),
        coordinates: written.coordinates.map(
          (curve) => curve && unrollCurve(curve, interval),
        ),
      },
    };
  });
}

/** The links from the root to a link, both with them. */
function wayTo(
  { links }: IAutoMovieResolvedRig,
  link: number,
): readonly number[] {
  const way: number[] = [];
  for (let at: number = link; at >= 0; at = links[at]!.parent) way.push(at);
  return way.reverse();
}
