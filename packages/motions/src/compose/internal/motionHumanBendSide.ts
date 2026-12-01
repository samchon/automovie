import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanBendSearchCandidate } from "./IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "./IHumanBendSearchScore";
import type { IHumanBendSideRank } from "./IHumanBendSideRank";
import { prepareHumanBendSideAcross } from "./humanBendSideAcross";
import { humanBendSideRanked } from "./humanBendSideRanked";

/*
 * Rank actual elbow candidates on the original bend point's radial side.
 * Parameter shoulder: World-metre shoulder point.
 * Parameter wrist: World-metre wrist point defining the swivel axis.
 * Parameter bend: World-metre point whose side of that axis the elbow takes.
 * Returns: The original legality/strain-first key inside the one-degree side
 * band and side-distance key outside it.
 */
export function motionHumanBendSide(
  shoulder: IAutoMovieVector3,
  wrist: IAutoMovieVector3,
  bend: IAutoMovieVector3,
): IHumanBendSideRank {
  const across: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanBendSideAcross(
      shoulder,
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(wrist, shoulder),
      ),
    );
  const b: IAutoMovieVector3 = across(bend);
  return (
    candidate: IHumanBendSearchCandidate,
  ): IHumanBendSearchScore => {
    const a: IAutoMovieVector3 = across(candidate.elbow);
    return humanBendSideRanked(
      AutoMovieEngineVector3.length(a) < 1e-9 || AutoMovieEngineVector3.length(b) < 1e-9
        ? 0
        : 1 - AutoMovieEngineVector3.dot(AutoMovieEngineVector3.normalize(a), AutoMovieEngineVector3.normalize(b)),
      candidate,
    );
  };
}
