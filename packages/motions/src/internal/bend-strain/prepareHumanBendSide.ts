import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanBendSearchCandidate } from "../bend-search/IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "../bend-search/IHumanBendSearchScore";
import type { IHumanBendSideRank } from "./IHumanBendSideRank";
import { humanBendSideRanked } from "./humanBendSideRanked";
import { prepareHumanBendSideAcross } from "./prepareHumanBendSideAcross";

/*
 * Fixed radial geometry of one actual ranked elbow sweep.
 */
/**
 * The ranking of one sweep about a fixed shoulder, wrist and hint: the axis and
 * the hint's unit across it are computed once, and each candidate's elbow is
 * projected and scored as the cold ranking does.
 */
export function prepareHumanBendSide(
  shoulder: IAutoMovieVector3,
  wrist: IAutoMovieVector3,
  bend: IAutoMovieVector3,
): IHumanBendSideRank {
  const axis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.subtract(wrist, shoulder),
  );
  const across: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanBendSideAcross(shoulder, axis);
  const hint: IAutoMovieVector3 = across(bend);
  const unit: IAutoMovieVector3 | undefined =
    AutoMovieCoreVector3.length(hint) < 1e-9
      ? undefined
      : AutoMovieCoreVector3.normalize(hint);
  return (
    candidate: IHumanBendSearchCandidate,
  ): IHumanBendSearchScore => {
    const a: IAutoMovieVector3 = across(candidate.elbow);
    if (unit === undefined || AutoMovieCoreVector3.length(a) < 1e-9)
      return humanBendSideRanked(0, candidate);
    return humanBendSideRanked(
      1 - AutoMovieCoreVector3.dot(AutoMovieCoreVector3.normalize(a), unit),
      candidate,
    );
  };
}
