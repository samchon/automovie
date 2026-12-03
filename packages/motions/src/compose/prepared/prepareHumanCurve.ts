import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { polynomialThroughReads } from "./polynomialThroughReads";
import {
  prepareHumanKeyReader,
  type IHumanKeyTrack,
} from "./prepareHumanKeyReader";
import { prepareRelateHumanRotation } from "./prepareRelateHumanRotation";

/*
 * A channel's stop, pass and velocity keys as a prepared curve's coefficients,
 * once.
 *
 * The engine's key curve decides every tangent (stop, declared velocity,
 * monotone modified Akima; `AutoMovieEngineMotionKeyCurve`), and each segment
 * is read at its own degree. A curve with a quintic segment stores degree
 * five throughout. Scalar and vector Hermite segments use zero padding.
 *
 * A rotation segment stores a rotation vector relative to its first key.
 * The displayed polynomial matches the selected reads of the engine arc.
 *
 * A one-key hold stores one degree-zero segment.
 */
export function prepareHumanCurve(
  channel: IHumanKeyTrack,
  rootStops: boolean = false,
): IAutoMovieMotionHumanPreparedCurve {
  const keys: readonly IKey[] = channel.keys;
  const times: number[] = keys.map(({ time }: IKey): number => time);
  const width: 1 | 3 | 4 =
    channel.type === "scalar" ? 1 : channel.type === "vector" ? 3 : 4;
  const read: (t: number) => readonly number[] = prepareHumanKeyReader(channel);
  if (
    rootStops && channel.type === "vector" && times.length > 1 &&
    channel.keys.every(({ type }): boolean => type === "stop")
  ) {
    const coefficients: number[] = channel.keys.slice(1).flatMap(
      (to: AutoMovieEngineMotionKeyCurve.IVectorKey, i: number): readonly number[] => {
        const from: AutoMovieEngineMotionKeyCurve.IVectorKey = channel.keys[i]!;
        const duration: number = to.time - from.time;
        // Use the engine's minimum-jerk polynomial (Flash and Hogan 1985).
        // Fitting absolute samples can change the moving terms after a constant
        // offset, which loses the exact shared-displacement proof.
        return (["x", "y", "z"] as const).flatMap((axis): readonly number[] => {
          const start: number = from.value[axis];
          const cubicScale: number =
            (to.value[axis] - start) / duration / duration / duration;
          return [
            start, 0, 0, 10 * cubicScale, -15 * cubicScale / duration,
            6 * cubicScale / duration / duration,
          ];
        });
      },
    );
    if (coefficients.every(Number.isFinite))
      return { times, width: 3, degree: 5, coefficients, minimumJerk: true };
  }
  const values: number = width === 4 ? 3 : width;
  const segments: readonly ISegment[] =
    keys.length === 1
      ? [{ start: keys[0]!.time, span: 0, degree: 0 }]
      : keys.slice(1).map(
          (next: IKey, i: number): ISegment => ({
            start: keys[i]!.time,
            span: next.time - keys[i]!.time,
            degree: keys[i]!.type === "stop" && next.type === "stop" ? 5 : 3,
          }),
        );
  const degree: 0 | 3 | 5 =
    keys.length === 1
      ? 0
      : segments.some((segment: ISegment): boolean => segment.degree === 5)
        ? 5
        : 3;
  const origins: number[] = [];
  const coefficients: number[] = [];
  for (const { start, span, degree: own } of segments) {
    const origin: readonly number[] = read(start);
    if (width === 4) origins.push(...origin);
    const relate: (value: readonly number[]) => readonly number[] =
      width === 4
        ? prepareRelateHumanRotation(origin)
        : (value: readonly number[]): readonly number[] => value;
    const reads: (readonly number[])[] = [];
    for (let x: number = 0; x <= own; ++x)
      reads.push(relate(read(start + (own === 0 ? 0 : (x * span) / own))));
    for (let v: number = 0; v < values; ++v) {
      const component: number = v;
      const polynomial: number[] = polynomialThroughReads(
        reads.map((value: readonly number[]): number => value[component]!),
        span,
      );
      for (let p: number = 0; p <= degree; ++p)
        coefficients.push(polynomial[p] ?? 0);
    }
  }
  return {
    times,
    width,
    degree,
    coefficients,
    ...(width === 4 ? { origins } : {}),
  };
}

/** Keep an admitted two-key scalar's exact stops for bounded playback. */
export function prepareHumanStopScalarCurve(
  from: AutoMovieEngineMotionKeyCurve.IStopKey,
  to: AutoMovieEngineMotionKeyCurve.IStopKey,
): IAutoMovieMotionHumanPreparedCurve {
  return {
    ...prepareHumanCurve({ type: "scalar", keys: [from, to] }),
    stops: [from.value, to.value],
  };
}

/*
 * A key of any channel.
 */
interface IKey {
  /* Whether it is a stop, a pass or a velocity key. */
  type: string;

  /* Its second. */
  time: number;
}

/*
 * A segment between two keys, or the one key's own.
 */
interface ISegment {
  /* Its first second. */
  start: number;

  /* How long it lasts, seconds. */
  span: number;

  /* Its own degree. */
  degree: 0 | 3 | 5;
}
