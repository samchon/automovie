import { AutoMovieEngineEnvelope, AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieHumanHeadCompiled, IAutoMovieHumanHeadNoseFrame, IAutoMovieHumanHeadPrior } from "@automovie/interface";
import { AutoMovieHumanHeadMath } from "../../../generation/AutoMovieHumanHeadMath";

import { ROOT } from "./ROOT";

export function prepareRidge(
  compiled: Pick<IAutoMovieHumanHeadCompiled, "profile" | "dorsum">,
  knots: IAutoMovieHumanHeadPrior.IFace["profileKnots"],
): (frame: IAutoMovieHumanHeadNoseFrame.IFrame, a: number) => number {
  const nasion: number = knots[0]!;
  const smoother: (ratio: number) => number =
    AutoMovieEngineEnvelope.prepareSmoother();
  return (frame: IAutoMovieHumanHeadNoseFrame.IFrame, a: number): number => {
    const v: number = frame.v;
    return v > nasion && v < 1
      ? Math.max(
          0,
          AutoMovieEngineNaturalSpline.evaluate(compiled.profile, v),
        ) *
          smoother((1 - v) / ROOT) *
          frame.lead *
          AutoMovieHumanHeadMath.bell(
            a /
              (frame.width *
                AutoMovieEngineNaturalSpline.evaluate(compiled.dorsum, v)),
          )
      : 0;
  };
}
