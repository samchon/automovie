import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionCurve,
  IAutoMovieMotionHold,
  IAutoMovieMotionInterval,
  IAutoMovieMotionTrack,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Bind the clock once. Joint coordinates remain unwrapped, while rotations follow the shortest arc. */
export function prepareMotionTrack(
  command: IAutoMovieMotionCurve | IAutoMovieMotionHold,
  start: number,
  end: number,
): IAutoMovieMotionTrack {
  const interval: IAutoMovieMotionInterval = { start, end };
  function requireTime(time: number): void {
    if (!Number.isFinite(time))
      throw new RangeError("A channel sample requires finite film seconds.");
  }
  function hold<T>(read: () => T): (time: number) => T {
    return (time: number): T => {
      requireTime(time);
      return read();
    };
  }
  if (command.type === "hold") {
    const { constant }: IAutoMovieMotionHold = command;
    switch (constant.type) {
      case "scalar":
        return {
          ...interval,
          type: constant.type,
          channel: { ...constant.channel },
          at: hold((): number => constant.value),
        };
      case "joint":
        return {
          ...interval,
          type: constant.type,
          channel: { ...constant.channel },
          at: hold((): readonly [number, number, number] => [...constant.value]),
        };
      case "position":
        return {
          ...interval,
          type: constant.type,
          channel: { ...constant.channel },
          at: hold((): IAutoMovieVector3 => ({ ...constant.value })),
        };
      case "rotation":
        return {
          ...interval,
          type: constant.type,
          channel: { ...constant.channel },
          at: hold((): IAutoMovieQuaternion => ({ ...constant.value })),
        };
      case "transform":
        return {
          ...interval,
          type: constant.type,
          channel: { ...constant.channel },
          at: hold((): IAutoMovieRigidTransform => copy(constant.value)),
        };
    }
  }
  const duration: number = end - start;
  const ease: ((u: number) => number) | undefined = command.shape === "linear"
    ? undefined
    : AutoMovieCoreMotionSampling.prepareMinimumJerk().share;
  function progress(time: number): number {
    requireTime(time);
    if (time <= start) return 0;
    if (time >= end) return 1;
    const u: number = (time - start) / duration;
    return ease === undefined ? u : ease(u);
  }
  function mix(a: number, b: number, u: number): number {
    return u === 0 ? a : u === 1 ? b : (1 - u) * a + u * b;
  }
  function segment(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): (
    u: number,
  ) => IAutoMovieVector3 {
    if (
      Number.isFinite(b.x - a.x) &&
      Number.isFinite(b.y - a.y) &&
      Number.isFinite(b.z - a.z)
    )
      return AutoMovieCoreVector3.prepareLerp(a, b);
    // Opposite finite extremes can overflow the difference even though every
    // point of the convex segment is finite. Weight the endpoints instead.
    return (u: number): IAutoMovieVector3 => ({
      x: mix(a.x, b.x, u),
      y: mix(a.y, b.y, u),
      z: mix(a.z, b.z, u),
    });
  }
  const { keys }: IAutoMovieMotionCurve = command;
  switch (keys.type) {
    case "scalar":
      return {
        ...interval,
        type: keys.type,
        channel: { ...keys.channel },
        at: (time: number): number => mix(keys.from, keys.to, progress(time)),
      };
    case "joint":
      return {
        ...interval,
        type: keys.type,
        channel: { ...keys.channel },
        at: (time: number): readonly [number, number, number] => {
          const u: number = progress(time);
          return [
            mix(keys.from[0], keys.to[0], u),
            mix(keys.from[1], keys.to[1], u),
            mix(keys.from[2], keys.to[2], u),
          ];
        },
      };
    case "position": {
      const position: (u: number) => IAutoMovieVector3 = segment(
        keys.from,
        keys.to,
      );
      return {
        ...interval,
        type: keys.type,
        channel: { ...keys.channel },
        at: (time: number): IAutoMovieVector3 => {
          const u: number = progress(time);
          return u === 0
            ? { ...keys.from }
            : u === 1
              ? { ...keys.to }
              : position(u);
        },
      };
    }
    case "rotation": {
      const rotation: (u: number) => IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareSlerp(
        keys.from,
        keys.to,
      );
      return {
        ...interval,
        type: keys.type,
        channel: { ...keys.channel },
        at: (time: number): IAutoMovieQuaternion => {
          const u: number = progress(time);
          return u === 0
            ? { ...keys.from }
            : u === 1
              ? { ...keys.to }
              : rotation(u);
        },
      };
    }
    case "transform": {
      const position: (u: number) => IAutoMovieVector3 = segment(
        keys.from.position,
        keys.to.position,
      );
      const rotation: (u: number) => IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareSlerp(
        keys.from.rotation,
        keys.to.rotation,
      );
      return {
        ...interval,
        type: keys.type,
        channel: { ...keys.channel },
        at: (time: number): IAutoMovieRigidTransform => {
          const u: number = progress(time);
          if (u === 0) return copy(keys.from);
          if (u === 1) return copy(keys.to);
          return { position: position(u), rotation: rotation(u) };
        },
      };
    }
  }
  function copy(value: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
    return { position: { ...value.position }, rotation: { ...value.rotation } };
  }
}
