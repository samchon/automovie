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
): (time: number) => readonly number[] {
  if (channel.type === "scalar") {
    const scalar: AutoMovieEngineMotionKeyCurve.IPrepared =
      AutoMovieEngineMotionKeyCurve.prepare(channel.keys, {
        angle: channel.angle === true,
      });
    return (time: number): readonly number[] => [scalar(time)];
  }
  if (channel.type === "vector") {
    const vector: AutoMovieEngineMotionKeyCurve.IPreparedVector =
      AutoMovieEngineMotionKeyCurve.prepareVector(channel.keys);
    return (time: number): readonly number[] => {
      const v: IAutoMovieVector3 = vector(time);
      return [v.x, v.y, v.z];
    };
  }
  const rotation: (time: number) => IAutoMovieQuaternion =
    AutoMovieEngineMotionKeyCurve.prepareRotation(channel.keys);
  return (time: number): readonly number[] => {
    const q: IAutoMovieQuaternion = rotation(time);
    return [q.x, q.y, q.z, q.w];
  };
}
