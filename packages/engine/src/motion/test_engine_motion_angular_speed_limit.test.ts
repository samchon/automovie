import {
  AutoMovieEngineMotionAttitude,
  AutoMovieEngineMotionStack,
} from "@automovie/engine";
import type {
  IAutoMovieMotionInfluence,
  IAutoMovieMotionModifier,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";

/**
 * A limit stage bounds the joint rotations requested by earlier modifiers.
 *
 * Scenarios:
 *
 * 1. A 60-degree yaw request crosses the quaternion hemisphere. The yaw
 *    follows its 48-degree/s cap and ends the last short span with 6 degrees
 *    remaining. A separate 18-degree pitch reaches its target in one span.
 * 2. Reads within and across keys obey both caps in shuffled order without
 *    resampling the requested rotations.
 * 3. The layer's rotations hold outside the half-open modifier window.
 *    The later contact stage writes the grip independently of the limit.
 */
export function test_engine_motion_angular_speed_limit(): void {
  const window: IAutoMovieMotionInfluence = {
    start: 1,
    end: 2.125,
    peak: 1,
    rise: 0,
    fall: 0,
  };
  const joints: readonly ["yaw", "pitch"] = ["yaw", "pitch"];
  const speeds: readonly [number, number] = [48, 96];
  const initial: Pose = {
    yaw: rotation("y", 170),
    pitch: rotation("x", 0),
    grip: rotation("z", 0),
  };
  const target: Pose = {
    yaw: rotation("y", -130),
    pitch: rotation("x", 18),
    grip: rotation("z", 60),
  };
  const planted: IAutoMovieQuaternion = rotation("z", 30);
  const layer: Modifier = {
    name: "request",
    stage: "layer",
    channels: ["yaw", "pitch", "grip"],
    influence: { ...window, start: 0, end: 3 },
    write: ({ time }: IAutoMovieMotionModifier.IWrite<Pose>): Pose =>
      time <= window.start ? initial : target,
  };
  const beforeLimit: (t: number) => Pose = prepareStack([layer]);
  let requests: number = 0;
  const limited: AutoMovieEngineMotionAttitude.ILimited =
    AutoMovieEngineMotionAttitude.prepareLimit({
      rotations: (t: number): readonly IAutoMovieQuaternion[] => {
        ++requests;
        const pose: Pose = beforeLimit(t);
        return joints.map((joint): IAutoMovieQuaternion => pose[joint]);
      },
      speeds,
      start: window.start,
      end: window.end,
      step: 0.25,
    });
  const limit: Modifier = {
    name: "cap",
    stage: "limit",
    channels: joints,
    influence: window,
    write: ({ time, posture }: IAutoMovieMotionModifier.IWrite<Pose>): Pose => {
      const [yaw, pitch]: IAutoMovieQuaternion[] = limited.at(time);
      return { ...posture, yaw: yaw!, pitch: pitch! };
    },
  };
  const contact: Modifier = {
    name: "plant",
    stage: "contact",
    channels: ["grip"],
    influence: layer.influence,
    write: ({ posture }: IAutoMovieMotionModifier.IWrite<Pose>): Pose => ({
      ...posture,
      grip: planted,
    }),
  };
  const read: (t: number) => Pose = prepareStack(
    AutoMovieEngineMotionStack.order([contact, limit, layer]),
    beforeLimit,
  );

  TestValidator.predicate(
    "the prepared window reads six keys and reports the lag at them",
    requests === 6 &&
      nclose(limited.lag[0]!, 48) &&
      nclose(limited.remaining[0]!, 6) &&
      nclose(limited.lag[1]!, 0) &&
      nclose(limited.remaining[1]!, 0),
  );
  const closing: IAutoMovieQuaternion[] = limited.at(window.end);
  TestValidator.predicate(
    "the last eighth of a second gives yaw six degrees of travel",
    qclose(closing[0]!, rotation("y", 224), 1e-12) &&
      qclose(closing[1]!, target.pitch, 1e-12),
  );
  for (const t of [2.0625, 1.125, 1.25, 1, 1.375, 1.125]) {
    const pose: Pose = read(t);
    TestValidator.predicate(
      `prepared rotation at ${t} s`,
      qclose(pose.yaw, rotation("y", 170 + 48 * (t - 1)), 1e-12) &&
        qclose(pose.pitch, rotation("x", Math.min(18, 72 * (t - 1))), 1e-12) &&
        qclose(pose.grip, planted, 1e-12),
    );
  }
  for (const [from, to] of [
    [1.0625, 1.125],
    [1.1875, 1.3125],
    [2.0625, 2.125],
  ] as const) {
    const later: IAutoMovieQuaternion[] = limited.at(to);
    const earlier: IAutoMovieQuaternion[] = limited.at(from);
    TestValidator.predicate(
      `joint speeds between ${from} and ${to} s`,
      speeds.every(
        (speed: number, j: number): boolean =>
          distance(earlier[j]!, later[j]!) <= speed * (to - from) + 1e-9,
      ),
    );
  }
  TestValidator.predicate(
    "the half-open stack stage yields to the layer at the right edge",
    qclose(read(0.999).yaw, initial.yaw, 1e-12) &&
      qclose(read(window.end).yaw, target.yaw, 1e-12) &&
      qclose(read(2.126).yaw, target.yaw, 1e-12) &&
      requests === 6,
  );

  function prepareStack(
    modifiers: readonly Modifier[],
    before: (t: number) => Pose = (): Pose => initial,
  ): (t: number) => Pose {
    const apply: ReturnType<
      typeof AutoMovieEngineMotionStack.prepareApply<Joint, Pose, Modifier>
    > = AutoMovieEngineMotionStack.prepareApply<Joint, Pose, Modifier>({
      modifiers,
      // All stages in this fixture have unit influence when active.
      blend: (base: Pose, after: Pose, channels: readonly Joint[]): Pose => {
        const pose: Pose = { ...base };
        for (const channel of channels) pose[channel] = after[channel];
        return pose;
      },
    });
    return (time: number): Pose =>
      apply({
        posture: initial,
        time,
        write: (modifier: Modifier, _index: number, posture: Pose): Pose =>
          modifier.write({ posture, time, before }),
      });
  }
}
type Joint = "yaw" | "pitch" | "grip";
type Pose = Record<Joint, IAutoMovieQuaternion>;

type Modifier = IAutoMovieMotionModifier<Joint, Pose>;

/** An analytic test rotation about one coordinate axis. */
function rotation(axis: "x" | "y" | "z", degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  return { x: 0, y: 0, z: 0, w: Math.cos(half), [axis]: Math.sin(half) };
}

/** Recover the shortest rotation angle in degrees from quaternion chords. */
function distance(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  const near: number = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z, a.w - b.w);
  const far: number = Math.hypot(a.x + b.x, a.y + b.y, a.z + b.z, a.w + b.w);
  return (720 * Math.asin(Math.min(near, far) / 2)) / Math.PI;
}
