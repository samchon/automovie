import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { curveChanges } from "../least-work/curveChanges";
import { basedFrames } from "./basedFrames";
import { numberFrames } from "./numberFrames";

/** Whether every frame with curves of its own that some frames read goes the same way in two lists of tracks. */
export function tracksAlike(
  frames: readonly IAutoMovieResolvedFrame[],
  before: ITracks,
  now: ITracks,
): boolean {
  return prepareTrackComparison(before, now)(frames);
}

/** Compare only the named tracks of two looks, in the order in which findTrack sees them. */
export function prepareTrackComparison(
  before: ITracks,
  now: ITracks,
): (frames: readonly IAutoMovieResolvedFrame[]) => boolean {
  if (before === now || (!before.length && !now.length)) return () => true;
  const numberOf = numberFrames();
  const index = (tracks: ITracks) => {
    const groups = new Map<number, ITracks[number][]>();
    for (const one of tracks) {
      const key = numberOf(one.frame);
      const group = groups.get(key);
      if (group) group.push(one);
      else groups.set(key, [one]);
    }
    return groups;
  };
  let old: ReturnType<typeof index> | undefined;
  let next: ReturnType<typeof index> | undefined;
  const alike = new Map<number, boolean>();
  return (frames) => innerTracked(frames).every((frame) => {
    const key = numberOf(frame);
    const known = alike.get(key);
    if (known !== undefined) return known;
    const a = (old ??= index(before)).get(key) ?? [];
    const b = (next ??= index(now)).get(key) ?? [];
    const same = a.length === b.length && a.every((one, i) => {
      const other = b[i]!;
      return one === other || (
        Object.is(one.interval.start, other.interval.start) &&
        Object.is(one.interval.end, other.interval.end) &&
        curveChanges(one.place, other.place, other.interval).length === 0 &&
        curveChanges(one.attitude, other.attitude, other.interval).length === 0
      );
    });
    alike.set(key, same);
    return same;
  });
}

type ITracks = readonly AutoMovieKinematicsFrameReading.ITrack[];

/** Those that are read at their own second, and those that one that is read at another second is made of. */
function innerTracked(
  frames: readonly IAutoMovieResolvedFrame[],
): ReturnType<typeof basedFrames> {
  const kept = (
    list: readonly IAutoMovieResolvedFrame[],
  ): readonly IAutoMovieResolvedFrame[] =>
    list.flatMap((frame) => (frame.type !== "derived"
      ? []
      : frame.rule.type === "held" || frame.rule.type === "delayed"
        ? frame.of
        : kept(frame.of)));
  const inner: readonly IAutoMovieResolvedFrame[] = kept(frames);
  return [
    ...basedFrames(frames),
    ...(inner.length === 0 ? [] : innerTracked(inner)),
  ];
}
