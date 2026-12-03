import type {
  IAutoMovieMinimumJerk,
  IAutoMovieMotionFrameSample,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion as Q } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 as V } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionPath as Path } from "../AutoMovieEngineMotionPath";
import { AutoMovieEngineMotionSampling } from "../AutoMovieEngineMotionSampling";
import type { AutoMovieEngineMotionTraffic as Traffic } from "../AutoMovieEngineMotionTraffic";

/** Read retained integrator spans without touching driver state or signals. */
export function prepareMotionTrafficDrive(
  id: string,
  lanes: readonly Traffic.ILane[],
  keys: readonly prepareMotionTrafficDrive.ITrafficKey[],
  events: readonly Traffic.IEvent[],
): Traffic.IDrive {
  const start: number = keys[0]!.time;
  const end: number = keys[keys.length - 1]!.time;
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      keys.length,
      (i: number): number => keys[i]!.time,
    );
  const jerk: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function keyAt(t: number): prepareMotionTrafficDrive.ITrafficKey {
    return keys[Math.max(0, after(t) - 1)]!;
  }
  function elapsed(key: prepareMotionTrafficDrive.ITrafficKey, t: number): number {
    return Math.max(0, Math.min(end, t) - key.time);
  }
  function travel(key: prepareMotionTrafficDrive.ITrafficKey, t: number): number {
    return key.distance + key.speed * elapsed(key, t);
  }

  return {
    id,
    start,
    end,
    events,
    instants: events.map(
      ({ type, time }): { label: string; time: number } => ({ label: type, time }),
    ),
    lane: (t: number): string => lanes[keyAt(t).lane]!.id,
    distance: (t: number): number => travel(keyAt(t), t),
    gap: (t: number): number => {
      const key: prepareMotionTrafficDrive.ITrafficKey = keyAt(t);
      return key.gap + key.gapRate * elapsed(key, t);
    },
    at: (t: number): IAutoMovieMotionFrameSample => {
      const key: prepareMotionTrafficDrive.ITrafficKey = keyAt(t);
      const time: number = Math.max(start, Math.min(end, t));
      const held: boolean = t < start || t >= end;
      const speed: number = held ? 0 : key.speed;
      const station: number = travel(key, time);
      const source: Path.ISample = lanes[key.lane]!.path.at(station);
      let position: IAutoMovieVector3 = source.point;
      let velocity: IAutoMovieVector3 = V.scale(source.tangent, speed);
      let acceleration: IAutoMovieVector3 = V.scale(source.curvature, speed * speed);
      let rotation: IAutoMovieQuaternion = source.rotation;
      let angularVelocity: IAutoMovieVector3 = V.cross(
        source.tangent,
        V.scale(source.curvature, speed),
      );
      if (key.change !== undefined) {
        const change: prepareMotionTrafficDrive.ITrafficChange = key.change;
        const target: Path.ISample = lanes[change.lane]!.path.at(
          station + change.shift,
        );
        const profile: IAutoMovieMinimumJerk.IProfile = jerk.profile(
          (time - change.start) / change.duration,
        );
        const across: IAutoMovieVector3 = V.subtract(target.point, source.point);
        const turn: IAutoMovieVector3 = V.subtract(target.tangent, source.tangent);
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
          const face: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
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
    },
  };
}

export namespace prepareMotionTrafficDrive {
  export interface ITrafficChange {
    readonly lane: number;
    readonly shift: number;
    readonly start: number;
    readonly end: number;
    readonly duration: number;
  }

  export interface ITrafficKey {
    readonly time: number;
    readonly lane: number;
    readonly distance: number;
    readonly speed: number;
    readonly gap: number;
    readonly gapRate: number;
    readonly change?: prepareMotionTrafficDrive.ITrafficChange;
  }
}
