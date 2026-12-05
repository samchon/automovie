import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineEnvelope } from "../../motion/AutoMovieEngineEnvelope";

import { AutoMovieEngineMotionWarp } from "../../motion/AutoMovieEngineMotionWarp";

/**
 * Prepare warp weight from cumulative chord length, as in Unreal's skew warp.
 */
export function warpPrepareSkew(
  path: (t: number) => IAutoMovieVector3,
  start: number,
  end: number,
  step: number,
): (t: number) => number {
  if (end <= start) throw new Error("A skew warp needs an advancing window");
  if (step <= 0) throw new Error("A skew warp needs a positive step");
  const duration: number = end - start;
  const count: number = Math.max(1, Math.ceil(duration / step));
  const lengths: number[] = [0];
  let previous: IAutoMovieVector3 = { ...path(start) };
  for (let i: number = 1; i <= count; ++i) {
    const point: IAutoMovieVector3 = {
      ...path(i === count ? end : start + (duration * i) / count),
    };
    lengths.push(
      lengths[i - 1]! + AutoMovieEngineVector3.distance(previous, point),
    );
    previous = point;
  }
  const whole: number = lengths[count]!;
  if (whole === 0) return AutoMovieEngineMotionWarp.prepareShare(start, end);
  const weights: readonly number[] = lengths.map(
    (length: number): number => length / whole,
  );
  const segments: readonly ((ratio: number) => number)[] = weights
    .slice(0, -1)
    .map((weight: number, i: number): ((ratio: number) => number) => {
      const next: number = weights[i + 1]!;
      return weight === next
        ? (): number => weight
        : AutoMovieEngineEnvelope.prepareLerp(weight, next);
    });
  return (t: number): number => {
    if (t <= start) return 0;
    if (t >= end) return 1;
    const along: number = ((t - start) / duration) * count;
    const i: number = Math.min(count - 1, Math.floor(along));
    return segments[i]!(along - i);
  };
}
