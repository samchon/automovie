import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryKeyframeSearch as Search,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMinimumJerk,
  IAutoMovieMotionFrameSample,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  IAutoMovieMotionMoved as Moved,
} from "@automovie/interface";

import type { ILaneCourse } from "./ILaneCourse";
import type { ILaneSample } from "./ILaneSample";
import type { ITrafficChange } from "./ITrafficChange";
import type { ITrafficEvent } from "./ITrafficEvent";
import type { ITrafficKey } from "./ITrafficKey";

/** Read retained integrator spans without touching driver state or signals. */
export function prepareMotionTrafficDrive(
  lanes: readonly ILaneCourse[],
  keys: readonly ITrafficKey[],
  events: readonly ITrafficEvent[],
): Moved.IBody {
  const start: number = keys[0]!.time;
  const end: number = keys[keys.length - 1]!.time;
  const after: (t: number) => number =
    Search.prepareFirstAfter(keys.length, (i: number): number => keys[i]!.time);
  const jerk: Sampling.IMinimumJerk =
    Sampling.prepareMinimumJerk();
  function keyAt(t: number): ITrafficKey {
    return keys[Math.max(0, after(t) - 1)]!;
  }
  function elapsed(
    key: ITrafficKey,
    t: number,
  ): number {
    return Math.max(0, Math.min(end, t) - key.time);
  }
  function travel(
    key: ITrafficKey,
    t: number,
  ): number {
    return key.distance + key.speed * elapsed(key, t);
  }

  function rate(t: number): IAutoMovieMotionFrameSample {
    const key: ITrafficKey = keyAt(t);
    const time: number = Math.max(start, Math.min(end, t));
    const held: boolean = t < start || t >= end;
    const speed: number = held ? 0 : key.speed;
    const station: number = travel(key, time);
    const source: ILaneSample = lanes[key.lane]!.path.at(station);
    let position: IAutoMovieVector3 = source.point;
    let velocity: IAutoMovieVector3 = V.scale(source.tangent, speed);
    let acceleration: IAutoMovieVector3 = V.scale(
      source.curvature,
      speed * speed,
    );
    let rotation: IAutoMovieQuaternion = source.rotation;
    let angularVelocity: IAutoMovieVector3 = V.cross(
      source.tangent,
      V.scale(source.curvature, speed),
    );
    if (key.change !== undefined) {
      const change: ITrafficChange = key.change;
      const target: ILaneSample = lanes[change.lane]!.path.at(
        station + change.shift,
      );
      const profile: IAutoMovieMinimumJerk.IProfile = jerk.profile(
        (time - change.start) / change.duration,
      );
      const across: IAutoMovieVector3 = V.subtract(target.point, source.point);
      const turn: IAutoMovieVector3 = V.subtract(
        target.tangent,
        source.tangent,
      );
      position = V.addScaled(position, across, profile.s);
      const ds: number = profile.ds / change.duration;
      const dds: number = profile.dds / change.duration ** 2;
      velocity = V.addScaled(
        V.addScaled(velocity, turn, profile.s * speed),
        across,
        ds,
      );
      const curvature: IAutoMovieVector3 = V.subtract(
        target.curvature,
        source.curvature,
      );
      acceleration = V.addScaled(
        V.addScaled(
          V.addScaled(acceleration, curvature, profile.s * speed * speed),
          turn,
          2 * ds * speed,
        ),
        across,
        dds,
      );
      const speed2: number = V.dot(velocity, velocity);
      if (speed2 > 0) {
        const face: IAutoMovieQuaternion = M.rotationBetween(
          source.tangent,
          velocity,
        );
        rotation = Q.multiply(face, rotation);
        angularVelocity = V.scale(V.cross(velocity, acceleration), 1 / speed2);
      }
    }
    return {
      transform: { position, rotation },
      velocity: held ? V.create() : velocity,
      acceleration: held ? V.create() : acceleration,
      angularVelocity: held ? V.create() : angularVelocity,
    };
  }
  return {
    start,
    end,
    rate,
    cycles: [],
    frame: () => null,
    instants: events.map(({ type, time }) => ({ name: type, time })),
    root: (t) => rate(t).transform,
    pose: (t) => ({ root: rate(t).transform, links: {}, travels: {} }),
  };
}
