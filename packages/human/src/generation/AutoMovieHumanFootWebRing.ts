import type {
  IAutoMovieHumanFootBody,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootPrior,
  IAutoMovieHumanFootWebRing,
} from "@automovie/interface";

import { AutoMovieHumanFootGeometry } from "./AutoMovieHumanFootGeometry";
import { AutoMovieHumanFootPrior } from "./AutoMovieHumanFootPrior";

/**
 * The web ring: the body's first section, in the oblique plane along the
 * clefts' line, shared out to the toes. Each cleft's across place meets the
 * ring's upper and lower boundaries at its two pinches; the hallux takes the
 * arc round the medial side, toes two to four a dorsal and a plantar arc
 * between their webs, the fifth toe the arc round the lateral side. The skin
 * from the ring to each toe's first section, a saddle at every web, is the web
 * surface (`AutoMovieHumanBodyWeb`, event `web: true`), the blend between the
 * body and the toes; each toe places its first section from its own anatomy
 * (`AutoMovieHumanFootToeRoot`), so the blend adapts to the toes.
 */
export namespace AutoMovieHumanFootWebRing {
  /** The web ring's arcs from the clefts' places across it. */
  export function of(
    k: IAutoMovieHumanFootFrame.IFrame,
    body: IAutoMovieHumanFootBody.IBody,
  ): IAutoMovieHumanFootWebRing.IWebRing {
    const ring: IAutoMovieHumanFootBody.ISection = body.section(0);
    const pinches: IOfPinch[] = AutoMovieHumanFootPrior.PRIOR.clefts.map(
      (c: readonly [number, number]): { dorsal: number; plantar: number } =>
        ring.pinches(
          AutoMovieHumanFootGeometry.dot(
            AutoMovieHumanFootGeometry.sub(
              k.at(c[0], c[1], 0),
              ring.frame.origin,
            ),
            ring.frame.v,
          ),
        ),
    );
    const count: number = AutoMovieHumanFootPrior.PRIOR.toes.length;
    const arcs: [number, number][][] = AutoMovieHumanFootPrior.PRIOR.toes.map(
      (_: IAutoMovieHumanFootPrior.IToe, i: number): [number, number][] => {
        if (i === 0) return [[pinches[0]!.plantar, pinches[0]!.dorsal]];
        if (i === count - 1)
          return [[pinches[i - 1]!.dorsal, pinches[i - 1]!.plantar]];

        return [
          [pinches[i - 1]!.dorsal, pinches[i]!.dorsal],
          [pinches[i]!.plantar, pinches[i - 1]!.plantar],
        ];
      },
    );

    return { arcs };
  }

  interface IOfPinch {
    dorsal: number;
    plantar: number;
  }
}
