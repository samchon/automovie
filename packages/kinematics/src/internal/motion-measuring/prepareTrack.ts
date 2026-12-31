import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { delayedSecond } from "../frame-reading/delayedSecond";
import { firstExistence } from "../frame-reading/firstExistence";
import { trackKnots } from "../frame-reading/trackKnots";
import { cordDistance } from "../staged-motion/cordDistance";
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
import { translationBend } from "./translationBend";

const WORLD: IAutoMovieResolvedFrame = {
  type: "fixed",
  body: -1,
  link: -1,
  site: -1,
  transform: AutoMovieGeometryRigReadingOperations.IDENTITY,
};

/** See the second frame from the first one over an interval. */
export function prepareTrack(
  context: IMeasureContext,
  from: IAutoMovieResolvedFrame,
  to: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
  along?: IAutoMovieResolvedStatement,
): ITrack {
  const pair: readonly IAutoMovieResolvedFrame[] = [from, to];
  const distance = along && cordDistance(along, context.schedule.seconds);
  const player: IFramePlayer = prepareFramePlayer(context, pair, distance ?? undefined);
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): ITrackEnd | IMeasureOpen => {
    const placed = player.place(pair, second, side);
    return "type" in placed ? placed : relateFrames(placed[0]!, placed[1]!);
  };
  // A frame of the motion before the corrections is smooth between the knots of that motion alone.
  const readsLaid: boolean = [from, to].flatMap(frameParts).some(isLaidFrame);
  const firstOf = firstExistence(context.motion);
  const cutsOf = (
    a: IAutoMovieResolvedFrame,
    b: IAutoMovieResolvedFrame,
    { start, end }: IAutoMovieMotionInterval,
  ): readonly number[] => [
    ...cutFrames(context.motion, a, b, { start, end }, context.eventCuts),
    ...(readsLaid && context.laid ? cutFrames(context.laid, a, b, { start, end }, context.eventCuts) : []),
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
  let direct: ReturnType<typeof translationBend> | undefined;
  return {
    cuts: distance ? [...cutsOf(from, to, interval), ...distance.times] : cutsOf(from, to, interval),
    directBend: () => {
      if (direct === undefined)
        direct = along ? null : translationBend(context.motion, from, to, interval);
      return direct;
    },
    read,
  };
}
