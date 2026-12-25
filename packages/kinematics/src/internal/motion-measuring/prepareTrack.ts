import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import { delayedSecond } from "../frame-reading/delayedSecond";
import { firstExistence } from "../frame-reading/firstExistence";
import { trackKnots } from "../frame-reading/trackKnots";
import { liveParts } from "../staged-motion/liveParts";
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

const WORLD: IAutoMovieResolvedFrame = {
  type: "fixed",
  body: -1,
  link: -1,
  site: -1,
  transform: Reading.IDENTITY,
};

/** See the second frame from the first one over an interval. */
export function prepareTrack(
  context: IMeasureContext,
  from: IAutoMovieResolvedFrame,
  to: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
): ITrack {
  const pair: readonly IAutoMovieResolvedFrame[] = [from, to];
  const player: IFramePlayer = prepareFramePlayer(context, pair);
  // Bounded per-side recent cache: retains live subdivision endpoints without growing unboundedly.
  const known: Record<AutoMovieCompilerSide, Map<number, ITrackEnd | IMeasureOpen>> = {
    left: new Map(),
    right: new Map(),
  };
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): ITrackEnd | IMeasureOpen => {
    const bucket: Map<number, ITrackEnd | IMeasureOpen> = known[side];
    const before: ITrackEnd | IMeasureOpen | undefined = bucket.get(second);
    if (before) {
      bucket.delete(second);
      bucket.set(second, before);
      return before;
    }
    const placed = player.place(pair, second, side);
    const end: ITrackEnd | IMeasureOpen = "type" in placed
      ? placed
      : relateFrames(placed[0]!, placed[1]!);
    if (bucket.size >= MAX_TRACK_RECENT) {
      const oldest: number | undefined = bucket.keys().next().value;
      if (oldest !== undefined) bucket.delete(oldest);
    }
    bucket.set(second, end);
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
  };
}

/** Maximum recent readings retained per side for live subdivision reuse. */
const MAX_TRACK_RECENT: number = 64;
