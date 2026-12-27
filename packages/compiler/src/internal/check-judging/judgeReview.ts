import type { IAutoMovieProductionCheckReview } from "@automovie/interface";

import type { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";

/** Judge a review check by the observation that a person recorded. */
export function judgeReview(
  { check, record }: AutoMovieCompilerCheckJudging.IReviewProps,
): AutoMovieCompilerCheckJudging.IVerdict {
  const { fromFrame, endFrame }: IAutoMovieProductionCheckReview["frames"] =
    check.frames;
  if (fromFrame < 0 || fromFrame >= endFrame)
    throw new Error(
      "A review check needs a nonempty zero-based frame interval.",
    );
  const frames: string =
    endFrame - fromFrame === 1
      ? `frame ${fromFrame}`
      : `frames ${fromFrame}–${endFrame - 1}`;
  function tell(
    state: AutoMovieCompilerCheckJudging.IVerdict["state"],
    message: string,
  ): AutoMovieCompilerCheckJudging.IVerdict {
    return { state, message, evidence: check.observation };
  }
  if (record.type === "missing")
    return tell(
      "awaiting-review",
      `Record ${check.viewed} review of ${frames}.`,
    );
  if (record.type === "damaged")
    return tell(
      "unobserved",
      `${record.reason}. Select a valid ${check.viewed} receipt for ${frames}.`,
    );

  const { observation, sameFile, sha256, span, accepts }: AutoMovieCompilerCheckJudging.IReviewedRecord =
    record;
  if (observation.subject !== check.subject || !sameFile)
    return tell(
      "awaiting-review",
      "The observation addresses a different subject or video.",
    );
  if (sha256 === null)
    return tell(
      "unobserved",
      `Restore or render ${check.file} before requesting review.`,
    );
  if (sha256 !== observation.sha256)
    return tell("stale", "The reviewer observed earlier bytes at this path.");
  const { observed, requested, cut }: AutoMovieCompilerCheckJudging.IObservation =
    observation;
  if (
    observation.viewed !== check.viewed ||
    observed === null ||
    observed.firstFrame > fromFrame ||
    observed.endFrame < endFrame ||
    observation.reviewer === null ||
    observation.decision === null ||
    (check.occurrence !== undefined &&
      (!cut.success ||
        cut.entry !== check.occurrence.entry ||
        cut.shot !== check.occurrence.shot))
  )
    return tell(
      "awaiting-review",
      `Record ${check.viewed} and a named decision for the current video over ${frames}.`,
    );
  if (span === "frame" && endFrame - fromFrame !== 1)
    return tell(
      "awaiting-review",
      `A ${check.viewed} decision can cover only one frame.`,
    );
  if (
    span === "interval" &&
    (requested.to === null ||
      requested.from > frameSecond(observed, fromFrame) ||
      requested.to < frameSecond(observed, endFrame))
  )
    return tell(
      "awaiting-review",
      "The recorded continuous review covers only part of the required span.",
    );
  return tell(
    accepts ? "passed" : "failed",
    `Recorded ${observation.viewed} ${observation.decision} by ${observation.reviewer}. ${observation.note}`,
  );
}

/**
 * The film second at which a frame starts.
 *
 * A selection takes in every frame that it only touches, so its seconds are compared with the
 * required frames beside the frames themselves.
 */
function frameSecond(
  { firstFrame, endFrame, start, end }: AutoMovieCompilerCheckJudging.IObservedFrames,
  frame: number,
): number {
  const stride: number = (end.ticks - start.ticks) / (endFrame - firstFrame);
  return (frame * stride * start.timeBase[0]) / start.timeBase[1];
}
