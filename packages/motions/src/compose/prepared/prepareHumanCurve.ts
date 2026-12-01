import type { AutoMovieEngineMotionKeyChannels } from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { polynomialThroughReads } from "./polynomialThroughReads";
import { prepareHumanKeyReader } from "./prepareHumanKeyReader";
import { relateHumanRotation } from "./relateHumanRotation";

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
  const keys: readonly { type: string; time: number }[] = channel.keys;
  const times: number[] = keys.map((key: { time: number }): number => key.time);
  const width: 1 | 3 | 4 =
    channel.type === "scalar" ? 1 : channel.type === "vector" ? 3 : 4;
  const values: number = width === 4 ? 3 : width;
  const quintic: boolean[] = times
    .slice(1)
    .map(
      (_time: number, i: number): boolean =>
        keys[i]!.type === "stop" && keys[i + 1]!.type === "stop",
    );
  const degree: 0 | 3 | 5 =
    times.length === 1 ? 0 : quintic.includes(true) ? 5 : 3;
  const read: (time: number) => readonly number[] =
    prepareHumanKeyReader(channel);
  const origins: number[] = [];
  const coefficients: number[] = [];
  const segments: number = Math.max(1, times.length - 1);
  for (let s: number = 0; s < segments; ++s) {
    const start: number = times[s]!;
    const span: number = times.length === 1 ? 0 : times[s + 1]! - start;
    const own: number = times.length === 1 ? 0 : quintic[s]! ? 5 : 3;
    const origin: readonly number[] = read(start);
    if (width === 4) origins.push(...origin);
    const reads: (readonly number[])[] = [];
    for (let x: number = 0; x <= own; ++x) {
      const value: readonly number[] = read(
        start + (own === 0 ? 0 : (x * span) / own),
      );
      reads.push(width === 4 ? relateHumanRotation(origin, value) : value);
    }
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
