import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieStagedMotion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFramePlayer } from "../motion-measuring/IFramePlayer";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { ITrack } from "../motion-measuring/ITrack";
import type { ITrackEnd } from "../motion-measuring/ITrackEnd";
import { cutFrames } from "../motion-measuring/cutFrames";
import { laidFrame } from "../motion-measuring/laidFrame";
import { prepareFramePlayer } from "../motion-measuring/prepareFramePlayer";
import { relateFrames } from "../motion-measuring/relateFrames";
import { linkFrame } from "./linkFrame";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * How far a frame of a body stands from where the motion before the corrections has it.
 *
 * The place is the difference of both places in the axes of the world, and the axes are those
 * of the played frame seen from the other one.
 */
export function trackApart(
  context: IMeasureContext,
  laid: IAutoMovieStagedMotion,
  frame: IAutoMovieResolvedFrameFixed,
  interval: IAutoMovieMotionInterval,
): ITrack {
  const world: IAutoMovieResolvedFrameFixed = linkFrame(-1, -1);
  const pair = [laidFrame(frame), frame] as const;
  const player: IFramePlayer = prepareFramePlayer(context, pair);
  const known: Record<AutoMovieCompilerSide, Map<number, ITrackEnd | IMeasureOpen>> = {
    left: new Map(),
    right: new Map(),
  };
  return {
    cuts: [
      ...cutFrames(context.motion, world, frame, interval),
      ...cutFrames(laid, world, frame, interval),
    ],
    read: (second, side) => {
      const found: ITrackEnd | IMeasureOpen | undefined = known[side].get(
        second,
      );
      if (found) return found;
      const placed = player.place(pair, second, side);
      const end: ITrackEnd | IMeasureOpen = "type" in placed
        ? placed
        : apart(placed[0]!, placed[1]!);
      known[side].set(second, end);
      return end;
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
