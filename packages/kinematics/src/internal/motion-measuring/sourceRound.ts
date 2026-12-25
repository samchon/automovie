import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import type { ITouchPair } from "../surface-touch/ITouchPair";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureSource } from "./IMeasureSource";
import type { ISurfacePoints } from "./ISurfacePoints";
import type { ITrack } from "./ITrack";
import { passSurface } from "./passSurface";
import { prepareTrack } from "./prepareTrack";
import { sourceWay } from "./sourceWay";

/**
 * How far a surface has slid over the one under it since both began to touch, or how fast.
 *
 * The point of touch follows from both shapes and from how they stand at each second. A
 * surface that rolls has a way of its frame and none of this kind.
 *
 * @param pair.first Whether the round side is the first one of the relation.
 * @param absent What is missing at a second, before anything is read there.
 * @param part `x` or `z` of the relation with its sign, or the whole length of the way.
 * @param whole From the begin of the touch to the last second that is asked.
 */
export function sourceRound(
  context: IMeasureContext,
  pair: { readonly flat: IAutoMovieResolvedFrame; readonly round: IAutoMovieResolvedFrame; readonly surface: ISurfacePoints; readonly first: boolean; readonly touch: ITouchPair | null },
  absent: (second: number, side: AutoMovieCompilerSide) => IMeasureOpen | null,
  part: "x" | "z" | "length",
  order: 0 | 1,
  unit: AutoMovieStagingUnit,
  whole: IAutoMovieMotionInterval,
  resolution: number,
  shortest: number,
): IMeasureSource {
  const track: ITrack = prepareTrack(context, pair.flat, pair.round, whole);
  const speed = (
    second: number,
    side: AutoMovieCompilerSide,
  ): number | IMeasureOpen => {
    const end = track.read(second, side);
    if ("type" in end) return end;
    const [x, z]: readonly [number, number] = passSurface(end, pair);
    return part === "x" ? x : part === "z" ? z : Math.sqrt(x * x + z * z);
  };
  return sourceWay({
    speed,
    absent,
    order,
    unit,
    begun: whole.start,
    ended: whole.end,
    edges: track.cuts,
    resolution,
    shortest,
  });
}
