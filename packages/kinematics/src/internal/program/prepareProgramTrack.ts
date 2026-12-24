import {
  AutoMovieGeometryMotionSampling,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionCurve,
  IAutoMovieMotionHold,
  IAutoMovieMotionTrack,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Compile normalized interpolation once and keep track reads independent. */
export function prepareProgramTrack(
  command: Context.IData<IAutoMovieMotionCurve | IAutoMovieMotionHold>,
  start: number,
  end: number,
): IAutoMovieMotionTrack | null {
  if (!(Number.isFinite(start) &&
    Number.isFinite(end) &&
    end >= start))
    return null;
  if (command.type === "curve" && !(end > start)) return null;
  const keys: Context.IData<IAutoMovieMotionCurve["keys"] | IAutoMovieMotionHold["constant"]> =
    command.type === "curve" ? command.keys : command.constant;
  const jerk: AutoMovieGeometryMotionSampling.IMinimumJerk | null =
    command.type === "curve" && command.shape === "minimumJerk"
      ? AutoMovieGeometryMotionSampling.prepareMinimumJerk()
      : null;
  function share(t: number): number {
    if (t <= start) return 0;
    if (t >= end) return 1;
    const u: number = (t - start) / (end - start);
    return jerk ? jerk.share(u) : u;
  }
  function mix(a: number, b: number, u: number): number {
    return (1 - u) * a + u * b;
  }
  function position(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    u: number,
  ): IAutoMovieVector3 {
    return { x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), z: mix(a.z, b.z, u) };
  }
  const { type, channel } = keys;
  switch (type) {
    case "scalar": {
      const a: number = "value" in keys ? keys.value : keys.from;
      const b: number = "value" in keys ? keys.value : keys.to;
      return { type, channel, start, end, at: (t) => mix(a, b, share(t)) };
    }
    case "joint": {
      const a: readonly number[] = "value" in keys ? keys.value : keys.from;
      const b: readonly number[] = "value" in keys ? keys.value : keys.to;
      return {
        type,
        channel,
        start,
        end,
        at(t) {
          const u: number = share(t);
          return [
            mix(a[0]!, b[0]!, u),
            mix(a[1]!, b[1]!, u),
            mix(a[2]!, b[2]!, u),
          ];
        },
      };
    }
    case "position": {
      const a: IAutoMovieVector3 = "value" in keys ? keys.value : keys.from;
      const b: IAutoMovieVector3 = "value" in keys ? keys.value : keys.to;
      return { type, channel, start, end, at: (t) => position(a, b, share(t)) };
    }
    case "rotation": {
      const read: (t: number) => IAutoMovieQuaternion = "value" in keys
        ? () => ({ ...keys.value })
        : Q.prepareSlerp(keys.from, keys.to);
      return { type, channel, start, end, at: (t) => read(share(t)) };
    }
    case "transform": {
      const a: IAutoMovieVector3 = "value" in keys
        ? keys.value.position
        : keys.from.position;
      const b: IAutoMovieVector3 = "value" in keys
        ? keys.value.position
        : keys.to.position;
      const read: (t: number) => IAutoMovieQuaternion = "value" in keys
        ? () => ({ ...keys.value.rotation })
        : Q.prepareSlerp(keys.from.rotation, keys.to.rotation);
      return {
        type,
        channel,
        start,
        end,
        at(t) {
          const u: number = share(t);
          return { position: position(a, b, u), rotation: read(u) };
        },
      };
    }
  }
}
