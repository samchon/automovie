import type { AutoMovieEngineMotionKeyChannels } from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { polynomialThroughReads } from "./polynomialThroughReads";
import { prepareHumanKeyReader } from "./prepareHumanKeyReader";
import { prepareRelateHumanRotation } from "./relateHumanRotation";

/*
 * A channel's stop, pass and velocity keys as a prepared curve's coefficients,
 * once.
 *
 * The engine's key curve decides every tangent (stop, declared velocity,
 * monotone modified Akima; `AutoMovieEngineMotionKeyCurve`), and each segment
 * is read back from it at its own degree, so no second spline exists: a
 * segment between two stops is that curve's minimum-jerk quintic, any other a
 * cubic Hermite, and `polynomialThroughReads` recovers either exactly. A curve
 * with any quintic segment holds degree 5 throughout, its cubic segments
 * padded with zero powers.
 *
 * A rotation segment holds the rotation vector from its first key, whose
 * quaternion is its origin. Between two stops the engine slerps on the
 * minimum-jerk share, a rotation vector along one axis, which the quintic
 * holds exactly; Godot's spherical cubic of a pass segment is matched at its
 * four reads, its keys and thirds.
 *
 * One key holds its value as a single degree-0 segment, its times that key's
 * alone. The engine's refusals of the keys (`VelocityRefusal`, times that do
 * not increase) propagate unchanged.
 */
export function prepareHumanCurve(
  channel: AutoMovieEngineMotionKeyChannels.IChannel,
): IAutoMovieMotionHumanPreparedCurve {
  const keys: readonly IKey[] = channel.keys;
  const times: number[] = keys.map(({ time }: IKey): number => time);
  const width: 1 | 3 | 4 =
    channel.type === "scalar" ? 1 : channel.type === "vector" ? 3 : 4;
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
  const read: (t: number) => readonly number[] = prepareHumanKeyReader(channel);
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
