import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { curveChanges } from "../least-work/curveChanges";
import { basedFrames } from "./basedFrames";
import { sameContent } from "./sameContent";

/** Whether every frame with curves of its own that some frames read goes the same way in two lists of tracks. */
export function tracksAlike(
  frames: readonly IAutoMovieResolvedFrame[],
  before: ITracks,
  now: ITracks,
): boolean {
  if (before === now) return true;
  return innerTracked(frames).every((frame): boolean => {
    const [was, is] = [before, now].map((tracks) => tracks.find((one) => sameContent(one.frame, frame)));
    if (was === undefined || is === undefined) return was === is;
    return sameContent(was.interval, is.interval)
      && curveChanges(was.place, is.place, is.interval).length === 0
      && curveChanges(was.attitude, is.attitude, is.interval).length === 0;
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
