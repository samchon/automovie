import type { IAutoMovieHumanFootBody, IAutoMovieHumanFootFrame, IAutoMovieHumanFootPrior, IAutoMovieHumanFootWebRing } from "@automovie/interface";
import { AutoMovieHumanFootGeometry } from "../../../generation/AutoMovieHumanFootGeometry";
import { AutoMovieHumanFootPrior } from "../../../generation/AutoMovieHumanFootPrior";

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
