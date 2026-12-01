import {
  AutoMovieEngineMotionKeyChannels,
  AutoMovieEngineMotionKeyCurve,
  AutoMovieEnginePhysicalRotationVector,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { polynomialThroughReads } from "./polynomialThroughReads";

/*
 * A channel's keys as a prepared curve's coefficients, once.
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
 * alone.
 *
 * The engine's refusals of the keys (`VelocityRefusal`, times that do not
 * increase) propagate unchanged.
 */
export function prepareHumanCurve(
  channel: AutoMovieEngineMotionKeyChannels.IChannel,
): IAutoMovieMotionHumanPreparedCurve {
  const keys: readonly { type: string; time: number }[] = channel.keys;
  const times: number[] = keys.map(
    (key: { time: number }): number => key.time,
  );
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
  const read: (time: number) => readonly number[] = reader(channel);
  const origins: number[] = [];
  const coefficients: number[] = [];
  const segments: number = Math.max(1, times.length - 1);
  for (let i: number = 0; i < segments; ++i) {
    const start: number = times[i]!;
    const span: number = times.length === 1 ? 0 : times[i + 1]! - start;
    const own: number = times.length === 1 ? 0 : quintic[i]! ? 5 : 3;
    const origin: readonly number[] = read(start);
    if (width === 4) origins.push(...origin);
    const reads: (readonly number[])[] = [];
    for (let x: number = 0; x <= own; ++x)
      reads.push(
        relative(width, origin, read(start + (own === 0 ? 0 : (x * span) / own))),
      );
    for (let v: number = 0; v < values; ++v) {
      const polynomial: number[] = polynomialThroughReads(
        reads.map((value: readonly number[]): number => value[v]!),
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
 * The engine's curve through the channel's keys, read as numbers: a scalar,
 * a vector's axes, or a quaternion's `x, y, z, w`.
 */
function reader(
  channel: AutoMovieEngineMotionKeyChannels.IChannel,
): (time: number) => readonly number[] {
  if (channel.type === "scalar") {
    const curve: AutoMovieEngineMotionKeyCurve.IPrepared =
      AutoMovieEngineMotionKeyCurve.prepare(channel.keys, {
        angle: channel.angle === true,
      });
    return (time: number): readonly number[] => [curve(time)];
  }
  if (channel.type === "vector") {
    const curve: AutoMovieEngineMotionKeyCurve.IPreparedVector =
      AutoMovieEngineMotionKeyCurve.prepareVector(channel.keys);
    return (time: number): readonly number[] => {
      const v: IAutoMovieVector3 = curve(time);
      return [v.x, v.y, v.z];
    };
  }
  const curve: (time: number) => IAutoMovieQuaternion =
    AutoMovieEngineMotionKeyCurve.prepareRotation(channel.keys);
  return (time: number): readonly number[] => {
    const q: IAutoMovieQuaternion = curve(time);
    return [q.x, q.y, q.z, q.w];
  };
}

/*
 * A read as the segment's values: itself, or for a rotation the rotation
 * vector from the segment's first quaternion.
 */
function relative(
  width: 1 | 3 | 4,
  origin: readonly number[],
  value: readonly number[],
): readonly number[] {
  if (width !== 4) return value;
  const from: IAutoMovieQuaternion = {
    x: origin[0]!,
    y: origin[1]!,
    z: origin[2]!,
    w: origin[3]!,
  };
  const to: IAutoMovieQuaternion = {
    x: value[0]!,
    y: value[1]!,
    z: value[2]!,
    w: value[3]!,
  };
  const r: IAutoMovieVector3 = AutoMovieEnginePhysicalRotationVector.log(
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(from),
      to,
    ),
  );
  return [r.x, r.y, r.z];
}
