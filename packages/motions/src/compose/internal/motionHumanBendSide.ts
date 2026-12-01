import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanBendSearchCandidate } from "./IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "./IHumanBendSearchScore";
import type { IHumanBendSideRank } from "./IHumanBendSideRank";
import { humanBendSideAcross } from "./humanBendSideAcross";
import { humanBendSideRanked } from "./humanBendSideRanked";

/*
 * Rank actual elbow candidates on the original bend point's radial side. Cold
 * rankings continue reading all supplied points at every candidate; prepare
 * shares only one explicitly unchanged sweep's axis/hint geometry.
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
  return (
    candidate: IHumanBendSearchCandidate,
  ): IHumanBendSearchScore => {
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(wrist, shoulder),
    );
    const a: IAutoMovieVector3 = humanBendSideAcross(shoulder, axis, candidate.elbow);
    const b: IAutoMovieVector3 = humanBendSideAcross(shoulder, axis, bend);
    return humanBendSideRanked(
      AutoMovieEngineVector3.length(a) < 1e-9 || AutoMovieEngineVector3.length(b) < 1e-9
        ? 0
        : 1 - AutoMovieEngineVector3.dot(AutoMovieEngineVector3.normalize(a), AutoMovieEngineVector3.normalize(b)),
      candidate,
    );
  };
}
