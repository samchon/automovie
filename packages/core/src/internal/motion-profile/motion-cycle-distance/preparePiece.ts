import type { IAutoMovieMotionCycle } from "@automovie/interface";

import { AutoMovieCoreKeyframeSearch } from "../../../math/optimization/AutoMovieCoreKeyframeSearch";
import type { IAffine as IMotionCycleDistanceAffine } from "./IAffine";

/**
 * The affine piece of the table at a speed: constant below the first row and
 * above the last, linear between rows. A speed exactly on a row takes the
 * piece above it, which agrees with the one below there.
 */
export function preparePiece(
  strides: readonly IAutoMovieMotionCycle.IStride[],
): (speed: number) => IMotionCycleDistanceAffine {
  const last: number = strides.length - 1;
  const first: IAutoMovieMotionCycle.IStride = strides[0]!;
  const final: IAutoMovieMotionCycle.IStride = strides[last]!;
  const below: IMotionCycleDistanceAffine = { base: first.length, slope: 0 };
  if (last === 0) return (): IMotionCycleDistanceAffine => below;
  const above: IMotionCycleDistanceAffine = { base: final.length, slope: 0 };
  const minimum: number = first.speed;
  const maximum: number = final.speed;
  const speeds: readonly number[] = strides.map(
    ({ speed }: IAutoMovieMotionCycle.IStride): number => speed,
  );
  const pieces: readonly IMotionCycleDistanceAffine[] = strides
    .slice(0, -1)
    .map((
      p: IAutoMovieMotionCycle.IStride,
      k: number,
    ): IMotionCycleDistanceAffine => {
      const q: IAutoMovieMotionCycle.IStride = strides[k + 1]!;
      const slope: number = (q.length - p.length) / (q.speed - p.speed);
      return { base: p.length - slope * p.speed, slope };
    });
  const locate: (speed: number) => number =
    AutoMovieCoreKeyframeSearch.prepareSegment(
      speeds.length,
      (index: number): number => speeds[index]!,
      "next",
    );
  return (speed: number): IMotionCycleDistanceAffine =>
    speed <= minimum
      ? below
      : speed >= maximum
        ? above
        : pieces[locate(speed)]!;
}
