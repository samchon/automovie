import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import type { AutoMovieEngineMotionAttitude } from "../AutoMovieEngineMotionAttitude";

/*
 * Rotations that follow the asked ones with each joint's turning speed capped:
 * at every key a joint turns toward its asked rotation by at most its speed
 * times the step. Ported from Godot's
 * `LimitAngularVelocityModifier3D::_process_modification` (Godot 7c97c29,
 * `scene/3d/limit_angular_velocity_modifier_3d.cpp`, MIT), run once over the
 * window's keys instead of once a frame.
 */
export function limitAngularSpeed(
  props: AutoMovieEngineMotionAttitude.ILimit,
): AutoMovieEngineMotionAttitude.ILimited {
  const step: number = props.step ?? 1 / 240;
  const { from, to }: AutoMovieEngineMotionAttitude.ILimit = props;
  // A last span shorter than rounding joins the one before it.
  const spans: number = Math.max(
    1,
    Math.ceil(((to - from) / step) * (1 - Number.EPSILON)),
  );
  const times: number[] = Array.from(
    { length: spans + 1 },
    (_: unknown, k: number): number => (k === spans ? to : from + k * step),
  );
  const keys: IAutoMovieQuaternion[][] = [
    props
      .rotations(from)
      .map(
        (asked: IAutoMovieQuaternion): IAutoMovieQuaternion =>
          AutoMovieEngineQuaternion.copy(asked),
      ),
  ];
  const lag: number[] = props.speeds.map((): number => 0);
  let remaining: number[] = lag;
  for (let k: number = 1; k <= spans; ++k) {
    const behind: number[] = [];
    keys.push(
      props
        .rotations(times[k]!)
        .map(
          (
            asked: IAutoMovieQuaternion,
            joint: number,
          ): IAutoMovieQuaternion => {
            const last: IAutoMovieQuaternion = keys[k - 1]![joint]!;
            const gap: number =
              AutoMovieEngineQuaternion.angle(last, asked) /
              AutoMovieEngineQuaternion.DEG2RAD;
            const turn: number = Math.min(
              gap,
              props.speeds[joint]! * (times[k]! - times[k - 1]!),
            );
            behind.push(gap - turn);
            lag[joint] = Math.max(lag[joint]!, gap - turn);
            return turn < gap
              ? AutoMovieEngineQuaternion.slerp(last, asked, turn / gap)
              : AutoMovieEngineQuaternion.copy(asked);
          },
        ),
    );
    remaining = behind;
  }
  return {
    at: (seconds: number): IAutoMovieQuaternion[] => {
      if (seconds < from || seconds > to)
        return props
          .rotations(seconds)
          .map(
            (asked: IAutoMovieQuaternion): IAutoMovieQuaternion =>
              AutoMovieEngineQuaternion.copy(asked),
          );
      const key: number = Math.min(
        spans - 1,
        Math.floor((seconds - from) / step),
      );
      const share: number =
        (seconds - times[key]!) / (times[key + 1]! - times[key]!);
      return keys[key]!.map(
        (low: IAutoMovieQuaternion, joint: number): IAutoMovieQuaternion =>
          AutoMovieEngineQuaternion.slerp(low, keys[key + 1]![joint]!, share),
      );
    },
    lag,
    remaining,
  };
}
