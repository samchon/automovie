import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameVariation } from "../../services/AutoMovieKinematicsFrameVariation";
import type { IFramePlayer } from "../motion-measuring/IFramePlayer";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { ITrack } from "../motion-measuring/ITrack";
import type { ITrackEnd } from "../motion-measuring/ITrackEnd";
import { cutFrames } from "../motion-measuring/cutFrames";
import { laidFrame } from "../motion-measuring/laidFrame";
import { prepareFramePlayer } from "../motion-measuring/prepareFramePlayer";
import { relateFrames } from "../motion-measuring/relateFrames";
import { spanTrack } from "../motion-measuring/spanTrack";
import { viewPieces } from "../motion-measuring/viewPieces";
import { linkFrame } from "./linkFrame";

type Variation = AutoMovieKinematicsFrameVariation.IVariation;

const UNBOUNDED: Variation = {
  place: new Float64Array(4).fill(Infinity),
  axes: new Float64Array(4).fill(Infinity),
};
const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * How far a frame of a body stands from where the motion before the corrections has it.
 *
 * The place is the difference of both places in the axes of the world, and the axes are those
 * of the played frame seen from the other one. Each motion is bounded by its own curves. The
 * rates of the difference are no greater than both together, and those of the axes follow from
 * the product rule.
 */
export function trackApart(
  context: IMeasureContext,
  laid: IAutoMovieStagedMotion,
  frame: IAutoMovieResolvedFrameFixed,
  interval: IAutoMovieMotionInterval,
): ITrack {
  const { motion, pieces, staging } = context;
  const world: IAutoMovieResolvedFrameFixed = linkFrame(-1, -1);
  const pair = [laidFrame(frame), frame] as const;
  const player: IFramePlayer = prepareFramePlayer(context, pair);
  const before: readonly IAutoMovieResolvedPieces[] = viewPieces(staging, laid);
  const known: Record<AutoMovieCompilerSide, Map<number, ITrackEnd | IMeasureOpen>> = {
    left: new Map(),
    right: new Map(),
  };
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): ITrackEnd | IMeasureOpen => {
    const found: ITrackEnd | IMeasureOpen | undefined = known[side].get(second);
    if (found) return found;
    const placed = player.place(pair, second, side);
    const end: ITrackEnd | IMeasureOpen = "type" in placed
      ? placed
      : apart(placed[0]!, placed[1]!);
    known[side].set(second, end);
    return end;
  };
  const bound = (
    of: readonly IAutoMovieResolvedPieces[],
    during: IAutoMovieMotionInterval,
  ): Variation => {
    const answer: IAutoMovieStagingResult<Variation> = AutoMovieKinematicsFrameVariation.bound(
      { staging, pieces: of, frame, in: null, interval: during },
    );
    return answer.success ? answer.value : UNBOUNDED;
  };
  return {
    cuts: [
      ...cutFrames(motion, world, frame, interval),
      ...cutFrames(laid, world, frame, interval),
    ],
    read,
    span: (start, end) => {
      const [begin, last] = [read(start, "right"), read(end, "left")];
      if ("type" in begin) return begin;
      if ("type" in last) return last;
      const [a, b]: readonly [Variation, Variation] = [
        bound(before, { start, end }),
        bound(pieces, { start, end }),
      ];
      return spanTrack(begin, last, end - start, {
        place: a.place.map((one, order) => one + b.place[order]!),
        axes: together(a.axes, b.axes),
      });
    },
  };
}

function apart(...[a, b]: Parameters<typeof relateFrames>): ITrackEnd {
  const list = ({ x, y, z }: IAutoMovieVector3): Float64Array => Float64Array.of(
    x,
    y,
    z,
  );
  const { subtract } = AutoMovieGeometryVector3;
  return {
    ...relateFrames(a, b),
    place: list(subtract(b.at.position, a.at.position)),
    placeRate: list(
      subtract(b.velocity?.linear ?? NONE, a.velocity?.linear ?? NONE),
    ),
  };
}

/** Greatest first to fourth rate of an attitude seen from another one, whose own ones are bounded. */
function together(a: Float64Array, b: Float64Array): Float64Array {
  const [a1, a2, a3, a4] = a as unknown as readonly [number, number, number, number];
  const [b1, b2, b3, b4] = b as unknown as readonly [number, number, number, number];
  if (!(a4 < Infinity && b4 < Infinity)) return UNBOUNDED.axes;
  return Float64Array.of(
    a1 + b1,
    a2 + 2 * a1 * b1 + b2,
    a3 + 3 * a2 * b1 + 3 * a1 * b2 + b3,
    a4 + 4 * a3 * b1 + 6 * a2 * b2 + 4 * a1 * b3 + b4,
  );
}
