import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanBendSearchCandidate } from "../../compose/internal/IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "../../compose/internal/IHumanBendSearchScore";
import type { IHumanBendSideRank } from "./IHumanBendSideRank";
import { humanBendSideRanked } from "./humanBendSideRanked";
import { prepareHumanBendSideAcross } from "./prepareHumanBendSideAcross";

/*
 * Fixed radial geometry of one actual ranked elbow sweep.
 */
/*
 * The ranking of one sweep about a fixed shoulder, wrist and hint: the axis
 * and the hint's unit across it are computed once, and each candidate's elbow
 * is projected and scored as the cold ranking does.
 */
export function prepareHumanBendSide(
  shoulder: IAutoMovieVector3,
  wrist: IAutoMovieVector3,
  bend: IAutoMovieVector3,
): IHumanBendSideRank {
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(wrist, shoulder),
  );
  const across: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanBendSideAcross(shoulder, axis);
  const hint: IAutoMovieVector3 = across(bend);
  const unit: IAutoMovieVector3 | undefined =
    AutoMovieEngineVector3.length(hint) < 1e-9
      ? undefined
      : AutoMovieEngineVector3.normalize(hint);
  return (
    candidate: IHumanBendSearchCandidate,
  ): IHumanBendSearchScore => {
    const a: IAutoMovieVector3 = across(candidate.elbow);
    if (unit === undefined || AutoMovieEngineVector3.length(a) < 1e-9)
      return humanBendSideRanked(0, candidate);
    return humanBendSideRanked(
      1 - AutoMovieEngineVector3.dot(AutoMovieEngineVector3.normalize(a), unit),
      candidate,
    );
  };
}
