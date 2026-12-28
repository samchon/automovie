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
  recent: unrollCurve.IRecent,
): readonly IBoundChain[] {
  return chain.map((written, index) => {
    const { rig } = motion.bodies[written.body]!;
    const next: IBodyCurves | undefined = chain[index + 1];
    const { parted } = written;
    return {
      rig,
      links: next
        ? wayTo(rig, next.link, written)
        : rig.links.map((_, link) => link),
      curves: {
        ...written,
        place: unrollCurve(written.place, interval, recent),
        attitude: unrollCurve(written.attitude, interval, recent),
        coordinates: written.coordinates.map(
          (curve) => curve && unrollCurve(curve, interval, recent),
        ),
        ...(parted && {
          parted: parted.map(({ link, place, attitude }) => ({
            link,
            place: unrollCurve(place, interval, recent),
            attitude: unrollCurve(attitude, interval, recent),
          })),
        }),
      },
    };
  });
}

/** The links to a link from the root, or from the one that came off, both with them. */
function wayTo(
  { links }: IAutoMovieResolvedRig,
  link: number,
  { parted }: IBodyCurves,
): readonly number[] {
  const way: number[] = [];
  for (let at: number = link; at >= 0; at = links[at]!.parent) {
    way.push(at);
    if (parted?.some((one) => one.link === at)) break;
  }
  return way.reverse();
}
