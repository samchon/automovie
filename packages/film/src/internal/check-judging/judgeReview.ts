import type { IAutoMovieProductionCheckReview } from "@automovie/interface";

import type { AutoMovieFilmCheckJudging } from "../../services/AutoMovieFilmCheckJudging";

/** Judge a review check by the observation that a person recorded. */
export function judgeReview({
  check,
  record,
}: AutoMovieFilmCheckJudging.IReviewProps): AutoMovieFilmCheckJudging.IVerdict {
  const { fromFrame, endFrame }: IAutoMovieProductionCheckReview["frames"] =
    check.frames;
  if (
    !Number.isSafeInteger(fromFrame) ||
    !Number.isSafeInteger(endFrame) ||
    fromFrame < 0 ||
    fromFrame >= endFrame
  )
    throw new Error(
      "A review check needs a nonempty zero-based frame interval.",
    );
  const frames: string =
    endFrame - fromFrame === 1
      ? `frame ${fromFrame}`
      : `frames ${fromFrame}–${endFrame - 1}`;
  function tell(
    state: AutoMovieFilmCheckJudging.IVerdict["state"],
    message: string,
  ): AutoMovieFilmCheckJudging.IVerdict {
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

  const {
    observation,
    sameFile,
    sha256,
    span,
    accepts,
  }: AutoMovieFilmCheckJudging.IReviewedRecord = record;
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
  const {
    observed,
    requested,
    cut,
  }: AutoMovieFilmCheckJudging.IObservation = observation;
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
  if (span === "interval") {
    const requiredStart: number = frameSecond(observed, fromFrame);
    const requiredEnd: number = frameSecond(observed, endFrame);
    if (
      requested.to === null ||
      !Number.isFinite(requested.from) ||
      !Number.isFinite(requested.to) ||
      !Number.isFinite(requiredStart) ||
      !Number.isFinite(requiredEnd) ||
      requested.from > requiredStart ||
      requested.to < requiredEnd
    )
      return tell(
        "awaiting-review",
        "The recorded continuous review covers only part of the required span.",
      );
  }
  return tell(
    accepts ? "passed" : "failed",
    `Recorded ${observation.viewed} ${observation.decision} by ${observation.reviewer}. ${observation.note}`,
  );
}

/**
 * The film second at which a frame starts.
 *
 * A selection takes in every frame that it only touches, so its seconds are
 * compared with the required frames beside the frames themselves.
 */
function frameSecond(
  {
    firstFrame,
    endFrame,
    start,
    end,
  }: AutoMovieFilmCheckJudging.IObservedFrames,
  frame: number,
): number {
  const spanFrames: number = endFrame - firstFrame;
  if (
    start.timeBase[0] === end.timeBase[0] &&
    start.timeBase[1] === end.timeBase[1]
  ) {
    const stride: number = (end.ticks - start.ticks) / spanFrames;
    const ticks: number = start.ticks + (frame - firstFrame) * stride;
    return (ticks * start.timeBase[0]) / start.timeBase[1];
  }
  const startSec: number = (start.ticks * start.timeBase[0]) / start.timeBase[1];
  const endSec: number = (end.ticks * end.timeBase[0]) / end.timeBase[1];
  return startSec + ((frame - firstFrame) * (endSec - startSec)) / spanFrames;
}
