import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieVector3,
} from "@automovie/interface";

import { conductArc } from "./conductArc";

/**
 * Prepare the baton tip's path over a conducted phrase: from the figure's top
 * into the first ictus over the lead before the first beat, then from ictus to
 * ictus on the beat clock, each beat's line lifted by its rebound arc
 * (`conductArc`), and held on the last ictus after the last beat.
 * Parameter ictus: Each beat's ictus, world metres, one per beat.
 * Parameter top: The figure's top, where the preparation starts, world metres.
 * Parameter beats: The beat clock: the count, the period and each beat's second.
 * Parameter lift: The rebound's height at mid-beat, metres.
 * Parameter exact: Whether each cue's own second opens its stroke.
 * Returns: The tip at seconds since the action's start, world metres.
 */
export function conductTip(
  ictus: readonly IAutoMovieVector3[],
  top: IAutoMovieVector3,
  beats: Pick<IAutoMovieMotionHumanDanceBeats, ConductBeats>,
  lift: number,
  exact: boolean = false,
): (t: number) => IAutoMovieVector3 {
  const start: number = beats.at(1);
  const period: number = beats.period;
  const opening: ReturnType<typeof conductArc> = conductArc(
    top,
    ictus[0]!,
    lift,
  );
  const strokes: IStroke[] = [];
  let cursor: number = start;
  for (let i: number = 1; i < beats.count; ++i) {
    const end: number = beats.at(i + 1);
    strokes.push({
      start: cursor,
      length: end - cursor,
      read: conductArc(ictus[i - 1]!, ictus[i]!, lift),
    });
    cursor = end;
  }
  const end: number = cursor;
  const stroked: ReturnType<
    typeof AutoMovieEngineKeyframeSearch.prepareSegment
  > = AutoMovieEngineKeyframeSearch.prepareSegment(
    strokes.length + 1,
    (index: number): number => strokes[index]?.start ?? end,
    "next",
  );
  return (t: number): IAutoMovieVector3 => {
    if (t <= start) return opening(t / start);
    if (t >= end) return ictus[ictus.length - 1]!;
    const index: number = exact
      ? stroked(t)
      : Math.min(
          strokes.length,
          Math.max(1, Math.floor((t - start) / period) + 1),
        ) - 1;
    const stroke: IStroke = strokes[index]!;
    return stroke.read((t - stroke.start) / stroke.length);
  };
}

/** One prepared beat's timing and spatial arc. */
interface IStroke {
  start: number;
  length: number;
  read: ReturnType<typeof conductArc>;
}

/**
 * The alternatives of `ConductBeats`'s site.
 */
type ConductBeats = "count" | "period" | "at";
