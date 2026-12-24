import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import type { IAutoMovieHostReviewObservation } from "../../review/IAutoMovieHostReviewObservation";
import { isTableKey } from "../command/isTableKey";
import { isDeliveryRatio } from "../delivery/isDeliveryRatio";
import { REVIEW_ACTIVITIES } from "./REVIEW_ACTIVITIES";
import { REVIEW_DECISIONS } from "./REVIEW_DECISIONS";
import { record } from "./record";

/** Read an admitted persisted review observation. */
export function readReviewObservation(
  value: unknown,
): IAutoMovieHostReviewObservation {
  if (!record(value) || !admitted(value))
    throw new Error("Invalid file review receipt");
  if (
    value.viewed !== null &&
    REVIEW_ACTIVITIES[value.viewed].span === "frame" &&
    (value.observed === null
      ? value.requested.to !== null
      : value.observed.endFrame - value.observed.firstFrame !== 1)
  )
    throw new Error(
      `Invalid file review receipt: a ${value.viewed} selects one frame`,
    );
  return value;
}

/**
 * Nonempty text remains distinguishable from an absent value.
 */
function readReviewObservationText(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

/**
 * An index in a nonnegative output frame grid.
 */
function readReviewObservationIndex(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/**
 * An explicitly requested film second.
 */
function readReviewObservationSecond(value: unknown): value is number {
  return typeof value === "number" && value >= 0;
}

/**
 * An exact timestamp with two positive rational clock terms.
 */
function timestamp(
  value: unknown,
): value is IAutoMovieDeliveryContentAudit.ITimestamp {
  return (
    record(value) &&
    Number.isSafeInteger(value.ticks) &&
    isDeliveryRatio(value.timeBase)
  );
}

/**
 * Validates the receipt's selected frame bounds and consistent native clock.
 */
function readReviewObservationObserved(
  value: unknown,
  from: number,
  to: number | null,
): value is NonNullable<IAutoMovieHostReviewObservation["observed"]> {
  if (
    !record(value) ||
    !readReviewObservationIndex(value.firstFrame) ||
    !readReviewObservationIndex(value.endFrame) ||
    !readReviewObservationIndex(value.frameCount) ||
    value.firstFrame >= value.endFrame ||
    value.endFrame > value.frameCount ||
    !timestamp(value.start) ||
    !timestamp(value.end) ||
    value.start.timeBase[0] !== value.end.timeBase[0] ||
    value.start.timeBase[1] !== value.end.timeBase[1] ||
    value.start.ticks < 0 ||
    value.end.ticks <= value.start.ticks
  )
    return false;
  const ticks: number = value.end.ticks - value.start.ticks;
  const frames: number = value.endFrame - value.firstFrame;
  const stride: number = ticks / frames;
  const [numerator, denominator]: IAutoMovieDeliveryContentAudit.ITimestamp["timeBase"] =
    value.start.timeBase;
  const start: number = (value.start.ticks * numerator) / denominator;
  const afterFirst: number =
    ((value.start.ticks + stride) * numerator) / denominator;
  const beforeEnd: number =
    ((value.end.ticks - stride) * numerator) / denominator;
  const end: number = (value.end.ticks * numerator) / denominator;
  return (
    Number.isSafeInteger(stride) &&
    BigInt(value.start.ticks) === BigInt(value.firstFrame) * BigInt(stride) &&
    start <= from &&
    from < afterFirst &&
    (to === null ? frames === 1 : beforeEnd < to && to <= end)
  );
}

/**
 * An assigned occurrence or an explicit limit on assignment.
 */
function readReviewObservationCut(
  value: unknown,
): value is IAutoMovieHostReviewObservation["cut"] {
  return (
    record(value) &&
    (value.success === true
      ? readReviewObservationIndex(value.entry) && readReviewObservationText(value.shot)
      : value.success === false &&
        (value.type === "ambiguous" || value.type === "unavailable") &&
        readReviewObservationText(value.reason))
  );
}

/**
 * The input shape and cross-field admission of a stored mark.
 */
function admitted(
  value: Record<string, unknown>,
): value is Record<string, unknown> & IAutoMovieHostReviewObservation {
  if (
    value.version !== 1 ||
    !readReviewObservationText(value.subject) ||
    !readReviewObservationText(value.file) ||
    typeof value.sha256 !== "string" ||
    !/^[0-9a-f]{64}$/u.test(value.sha256) ||
    !readReviewObservationText(value.note) ||
    !(value.previous === null || readReviewObservationText(value.previous)) ||
    !record(value.requested) ||
    !readReviewObservationSecond(value.requested.from) ||
    (value.requested.to !== null &&
      (!readReviewObservationSecond(value.requested.to) ||
        value.requested.to <= value.requested.from)) ||
    !readReviewObservationCut(value.cut)
  )
    return false;
  if (
    !(
      (value.reviewer === null &&
        value.decision === null &&
        value.viewed === null) ||
      (readReviewObservationText(value.reviewer) &&
        isTableKey(REVIEW_DECISIONS, value.decision) &&
        isTableKey(REVIEW_ACTIVITIES, value.viewed) &&
        (REVIEW_ACTIVITIES[value.viewed].span === "frame" ||
          value.requested.to !== null))
    )
  )
    return false;
  if (
    "picks" in value &&
    !(value.requested.to === null &&
    readReviewObservationPicks(value.picks))
  )
    return false;
  return value.observed === null
    ? readReviewObservationText(value.unavailable) &&
        !value.cut.success &&
        value.cut.type === "unavailable"
    : value.unavailable === null &&
        readReviewObservationObserved(value.observed, value.requested.from, value.requested.to);
}

/**
 * A mark's picks: their current-source scope, the points and one answer per
 * point, and the module, record and digest that reproduce them.
 */
function readReviewObservationPicks(
  value: unknown,
): value is IAutoMovieHostReviewObservation.IPicks {
  return (
    record(value) &&
    value.source === "current-source" &&
    Array.isArray(value.points) &&
    value.points.length !== 0 &&
    value.points.every(
      (point: unknown): boolean =>
        record(point) &&
        typeof point.u === "number" &&
        typeof point.v === "number",
    ) &&
    (!("view" in value) || readReviewObservationText(value.view)) &&
    readReviewObservationSecond(value.seconds) &&
    readReviewObservationText(value.module) &&
    (value.props === null || readReviewObservationText(value.props)) &&
    readReviewObservationText(value.record) &&
    typeof value.sha256 === "string" &&
    /^[0-9a-f]{64}$/u.test(value.sha256) &&
    Array.isArray(value.results) &&
    value.results.length === value.points.length &&
    value.results.every(
      (result: unknown): boolean =>
        record(result) &&
        Array.isArray(result.hits) &&
        Array.isArray(result.skipped),
    )
  );
}
