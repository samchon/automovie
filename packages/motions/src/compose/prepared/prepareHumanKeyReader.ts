import {
  AutoMovieEngineMotionKeyCurve,
  type AutoMovieEngineMotionKeyChannels,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The engine's curve through a channel's keys, read as numbers: a scalar, a
 * vector's axes, or a quaternion's `x, y, z, w`.
 */
export function prepareHumanKeyReader(
  channel: AutoMovieEngineMotionKeyChannels.IChannel,
): (t: number) => readonly number[] {
  if (channel.type === "scalar") {
    const scalar: AutoMovieEngineMotionKeyCurve.IPrepared =
      AutoMovieEngineMotionKeyCurve.prepare(channel.keys, {
        angle: channel.angle === true,
      });
    return (t: number): readonly number[] => [scalar(t)];
  }
  if (channel.type === "vector") {
    const vector: AutoMovieEngineMotionKeyCurve.IPreparedVector =
      AutoMovieEngineMotionKeyCurve.prepareVector(channel.keys);
    return (t: number): readonly number[] => {
      const v: IAutoMovieVector3 = vector(t);
      return [v.x, v.y, v.z];
    };
  }
  const rotation: (t: number) => IAutoMovieQuaternion =
    AutoMovieEngineMotionKeyCurve.prepareRotation(channel.keys);
  return (t: number): readonly number[] => {
    const q: IAutoMovieQuaternion = rotation(t);
    return [q.x, q.y, q.z, q.w];
  };
}
