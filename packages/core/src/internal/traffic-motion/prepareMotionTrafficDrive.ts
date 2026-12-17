import type {
  IAutoMovieMinimumJerk,
  IAutoMovieMotionFrameSample,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import { AutoMovieCoreQuaternion as Q } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 as V } from "../../math/algebra/AutoMovieCoreVector3";
import { AutoMovieCoreKeyframeSearch } from "../../math/optimization/AutoMovieCoreKeyframeSearch";
import { AutoMovieCoreMotionSampling } from "../../motion/interpolation/AutoMovieCoreMotionSampling";
import type { AutoMovieCoreMotionTraffic as Traffic } from "../../motion/schedule/AutoMovieCoreMotionTraffic";
import type { AutoMovieCoreMotionPath as Path } from "../../motion/trajectory/AutoMovieCoreMotionPath";
import type { ITrafficChange as IPrepareMotionTrafficDriveTrafficChange } from "./prepare-motion-traffic-drive/ITrafficChange";
import type { ITrafficKey as IPrepareMotionTrafficDriveTrafficKey } from "./prepare-motion-traffic-drive/ITrafficKey";

/** Read retained integrator spans without touching driver state or signals. */
export function prepareMotionTrafficDrive(
  id: string,
  lanes: readonly Traffic.ILane[],
  keys: readonly IPrepareMotionTrafficDriveTrafficKey[],
  events: readonly Traffic.IEvent[],
): Traffic.IDrive {
  const start: number = keys[0]!.time;
  const end: number = keys[keys.length - 1]!.time;
  const after: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAfter(
      keys.length,
      (i: number): number => keys[i]!.time,
    );
  const jerk: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  function keyAt(t: number): IPrepareMotionTrafficDriveTrafficKey {
    return keys[Math.max(0, after(t) - 1)]!;
  }
  function elapsed(
    key: IPrepareMotionTrafficDriveTrafficKey,
    t: number,
  ): number {
    return Math.max(0, Math.min(end, t) - key.time);
  }
  function travel(
    key: IPrepareMotionTrafficDriveTrafficKey,
    t: number,
  ): number {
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
      const key: IPrepareMotionTrafficDriveTrafficKey = keyAt(t);
      return key.gap + key.gapRate * elapsed(key, t);
    },
    at: (t: number): IAutoMovieMotionFrameSample => {
      const key: IPrepareMotionTrafficDriveTrafficKey = keyAt(t);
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
        const change: IPrepareMotionTrafficDriveTrafficChange = key.change;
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
          const face: IAutoMovieQuaternion = AutoMovieCoreMath.rotationBetween(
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
