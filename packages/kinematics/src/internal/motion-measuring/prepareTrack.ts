import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameVariation } from "../../services/AutoMovieKinematicsFrameVariation";
import { delayedSecond } from "../frame-reading/delayedSecond";
import { firstExistence } from "../frame-reading/firstExistence";
import { trackKnots } from "../frame-reading/trackKnots";
import { liveParts } from "../staged-motion/liveParts";
import { IDENTITY } from "../staging-reading/IDENTITY";
import type { IFramePlayer } from "./IFramePlayer";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";
import { cutFrames } from "./cutFrames";
import { frameParts } from "./frameParts";
import { isLaidFrame } from "./isLaidFrame";
import { prepareFramePlayer } from "./prepareFramePlayer";
import { relateFrames } from "./relateFrames";
import { spanTrack } from "./spanTrack";

const UNBOUNDED: Float64Array = new Float64Array(4).fill(Infinity);

const WORLD: IAutoMovieResolvedFrame = {
  type: "fixed",
  body: -1,
  link: -1,
  site: -1,
  transform: IDENTITY,
};

/** See the second frame from the first one over an interval. */
export function prepareTrack(
  context: IMeasureContext,
  from: IAutoMovieResolvedFrame,
  to: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
): ITrack {
  const player: IFramePlayer = prepareFramePlayer(context, [from, to]);
  const known: Record<AutoMovieCompilerSide, Map<number, ITrackEnd | IMeasureOpen>> = {
    left: new Map(),
    right: new Map(),
  };
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): ITrackEnd | IMeasureOpen => {
    const before: ITrackEnd | IMeasureOpen | undefined = known[side].get(
      second,
    );
    if (before) return before;
    const placed = player.place([from, to], second, side);
    const end: ITrackEnd | IMeasureOpen = "type" in placed
      ? placed
      : relateFrames(placed[0]!, placed[1]!);
    known[side].set(second, end);
    return end;
  };
  // A frame of the motion before the corrections is smooth between the knots of that motion alone.
  const readsLaid: boolean = [from, to].flatMap(frameParts).some(isLaidFrame);
  const firstOf = firstExistence(context.motion);
  const cutsOf = (
    a: IAutoMovieResolvedFrame,
    b: IAutoMovieResolvedFrame,
    { start, end }: IAutoMovieMotionInterval,
  ): readonly number[] => [
    ...cutFrames(context.motion, a, b, { start, end }),
    ...(readsLaid && context.laid ? cutFrames(context.laid, a, b, { start, end }) : []),
    ...trackKnots(context.tracks, [a, b]),
    // One with a delay is cut where the frame that it names was, and where it begins to move.
    ...[a, b].flatMap(liveParts).flatMap((part): readonly number[] => {
      if (part.type !== "derived" || part.rule.type !== "delayed") return [];
      const { seconds } = part.rule;
      const { second: first } = delayedSecond(
        part,
        -Infinity,
        "right",
        context.motion.interval.start,
        firstOf,
      );
      const before: readonly number[] = cutsOf(WORLD, part.of[0]!, {
        start: start - seconds,
        end: end - seconds,
      });
      return [first, ...before].map((cut) => cut + seconds);
    }),
  ];
  return {
    cuts: cutsOf(from, to, interval),
    read,
    span: (start, end) => {
      const [begin, last] = [read(start, "right"), read(end, "left")];
      if ("type" in begin) return begin;
      if ("type" in last) return last;
      const bound = AutoMovieKinematicsFrameVariation.bound({
        staging: context.staging,
        pieces: context.pieces,
        tracks: context.tracks,
        frame: to,
        in: from,
        interval: { start, end },
      });
      return spanTrack(
        begin,
        last,
        end - start,
        bound.success ? bound.value : { place: UNBOUNDED, axes: UNBOUNDED },
      );
    },
  };
}
