import type {
  IAutoMovieMotionInterval,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTimePlacement,
} from "@automovie/interface";

import type {
  AutoMovieEngineMotionSampling,
} from "../../../motion/AutoMovieEngineMotionSampling";
import type { IAutoMovieEngineRefusal } from "../../../motion/IAutoMovieEngineRefusal";
import type { IPlaybackClock } from "./IPlaybackClock";
import type { PlaybackProjection } from "./PlaybackProjection";
import type { ProjectedBinding } from "./ProjectedBinding";
import { playbackRefusal } from "./playbackRefusal";
import { preparePeriodicPlayback } from "./preparePeriodicPlayback";
import { preparePlaybackSlot } from "./preparePlaybackSlot";
import { prepareUnloopedPlayback } from "./prepareUnloopedPlayback";

/**
 * Validate a playback placement and bind its projected source reader.
 *
 * Seams, boundary values and loop legs are prepared once; each bound reader
 * only projects a parent second.
 */
export function preparePlaybackClock<T>(
  props: AutoMovieEngineMotionSampling.IPlaybackTime,
  project: PlaybackProjection<T>,
):
  | IAutoMovieMotionPreparationSuccess<IPlaybackClock<T>>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionSampling.PlaybackTimeFailure> {
  const { source, parent, loop, placement, pointSide = "after" } = props;
  const { start, end }: IAutoMovieMotionInterval = source;
  const { start: open, end: close }: IAutoMovieMotionInterval = parent;
  const { offset, scale }: IAutoMovieMotionTimePlacement = placement;
  if (start > end)
    return playbackRefusal(
      "interval",
      "source.end",
      end,
      "Order the source interval.",
    );
  if (open > close)
    return playbackRefusal(
      "interval",
      "parent.end",
      close,
      "Order the parent window.",
    );
  const rate: number = 1 / scale;
  // The reciprocal of the scale can overflow or underflow.
  if (rate === 0 || Math.abs(rate) === Infinity)
    return playbackRefusal(
      "scale",
      "placement.scale",
      scale,
      "Use an invertible scale with a representable rate.",
    );
  if (Math.abs(offset) === Infinity)
    return playbackRefusal(
      "scale",
      "placement.offset",
      offset,
      "Use a finite placement offset.",
    );

  const from: number = rate > 0 ? start : end;
  const to: number = rate > 0 ? end : start;
  const first: number = offset + scale * from;
  const last: number = offset + scale * to;
  const pointSource: boolean = start === end;
  if (loop !== "repeat" && loop !== "mirror") {
    if (from !== to && first >= last)
      return playbackRefusal(
        "scale",
        "placement.scale",
        scale,
        "Separate the projected source endpoints.",
      );
    const bind: ProjectedBinding<T> = prepareUnloopedPlayback(
      from,
      to,
      first,
      last,
      offset,
      rate,
      project,
    );
    return {
      success: true,
      value: { pointSource, open, close, pointSide, bind },
    };
  }
  if (open === close && Math.abs(open) === Infinity)
    return playbackRefusal(
      "interval",
      "parent.start",
      open,
      "Use a finite parent second for a periodic point.",
    );

  const scaleMagnitude: number = Math.abs(scale);
  const sourceSpan: number = end - start;
  // Opposite finite ends can overflow their own difference.
  const span: number =
    sourceSpan === Infinity
      ? scaleMagnitude * end - scaleMagnitude * start
      : scaleMagnitude * sourceSpan;
  const halfSpan: number = span / 2;
  const halfFirst: number = first / 2;
  const seam: (leg: number) => number = (leg: number): number => {
    if (leg === 0) return first;
    if (leg === 1) return last;
    // A far leg can overflow its distance.
    const distance: number = leg * span;
    return Math.abs(distance) === Infinity
      ? (halfFirst + leg * halfSpan) * 2
      : first + distance;
  };
  // The scaled span can overflow, and far seams can round onto the window.
  if (
    first >= last ||
    span <= 0 ||
    span === Infinity ||
    seam(-1) >= first ||
    last >= seam(2)
  )
    return playbackRefusal(
      "loop",
      "source",
      span,
      "Use a positive source leg with distinct projected seams.",
    );

  const legAt: (t: number) => number = preparePlaybackSlot(first, span, seam);
  for (const boundary of [open, close]) {
    if (Math.abs(boundary) === Infinity) continue;
    const leg: number = legAt(boundary);
    const opening: number = seam(leg);
    if (
      !Number.isSafeInteger(leg - 1) ||
      !Number.isSafeInteger(leg + 1) ||
      seam(leg - 1) >= opening ||
      opening > boundary ||
      boundary >= seam(leg + 1)
    )
      return playbackRefusal(
        "loop",
        "parent",
        boundary,
        "Use a window whose projected legs are distinguishable.",
      );
  }
  const bind: ProjectedBinding<T> = preparePeriodicPlayback(
    from,
    to,
    rate,
    span,
    loop === "mirror",
    first,
    last,
    seam,
    legAt,
    project,
  );
  return {
    success: true,
    value: { pointSource, open, close, pointSide, bind },
  };
}
