import {
  AutoMovieGeometryMotionSampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionCourseStates as Course,
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";

import { routeIndex } from "./routeIndex";

const ease = AutoMovieGeometryMotionSampling.prepareMinimumJerk();
const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const labels = ["entry", "flare", "cushion", "touchdown"];

/** Keyed autorotation. The shaft's rate channel integrates its own blade travel. */
export function prepareDescent({ states, start: offset = 0, limits }: Course) {
  const heading = states[0]?.heading;
  if (states.length !== 4 || !Number.isFinite(heading ?? 0) ||
      (limits &&
        Object.values(limits).some((v) => v !== undefined))) return null;
  const yaw = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(heading ?? 0);
  const axis = Q.rotateVector(yaw, { x: 1, y: 0, z: 0 });
  const keys = [];
  for (
    const { time, position, velocity, pitch: angle, heading: h, rotation, approach } of
    states
  ) {
    if (h !== heading || rotation || approach || !velocity || time === undefined ||
        angle === undefined || !(Math.abs(angle) <= 180) ||
        ![offset + time, V.length(position), V.length(velocity)].every(Number.isFinite)) return null;
    keys.push({
      time: offset + time,
      position: V.copy(position),
      velocity: V.copy(velocity),
      angle,
    });
  }
  const spans: { start: number; a: typeof keys[number]; b: typeof keys[number];
    linear: IAutoMovieVector3; quadratic: IAutoMovieVector3; cubic: IAutoMovieVector3;
    inverse: number; turn: number
  }[] = [];
  for (let i = 1; i < keys.length; ++i) {
    const a = keys[i - 1]!, b = keys[i]!;
    const duration = b.time - a.time;
    const inverse = 1 / duration;
    const delta = V.subtract(b.position, a.position);
    // All three Bernstein controls of the quadratic vertical rate must descend.
    if (!(duration > 0 && delta.y < 0 && Number.isFinite(inverse * inverse)) ||
        Math.max(a.velocity.y, b.velocity.y, 3 * delta.y * inverse - a.velocity.y - b.velocity.y) > 0) return null;
    // Godot 7c97c297793c glTF Hermite segment, power basis in unit time.
    const linear = V.scale(a.velocity, duration);
    const final = V.scale(b.velocity, duration);
    const quadratic = V.subtract(
      V.addScaled(V.scale(delta, 3), linear, -2),
      final,
    );
    const cubic = V.addScaled(V.add(linear, final), delta, -2);
    const bound = V.length(linear) +
      2 * V.length(quadratic) +
      6 * V.length(cubic);
    if (!Number.isFinite(bound * Math.max(1, inverse * inverse))) return null;
    spans.push({
      start: a.time,
      a,
      b,
      linear,
      quadratic,
      cubic,
      inverse,
      turn: b.angle - a.angle,
    });
  }
  const start = keys[0]!.time, end = keys[3]!.time;
  return {
    start,
    end,
    instants: keys.map(({ time }, i) => ({ time, label: labels[i]! })),
    at(time: number): IAutoMovieMotionFrameSample {
      const t = Math.max(start, Math.min(end, time));
      const { a, b, linear, quadratic, cubic, inverse, turn } = spans[routeIndex(spans, t, (
        s,
      ) => s.start)]!;
      const u = t === b.time ? 1 : (t - a.time) * inverse;
      const key = t === b.time ? b : t === a.time ? a : undefined;
      const { s, ds } = ease.profile(u);
      const position = key
        ? V.copy(key.position)
        : V.addScaled(
            a.position,
            V.addScaled(linear, V.addScaled(quadratic, cubic, u), u),
            u,
          );
      return {
        transform: {
          position,
          rotation: Q.multiply(yaw, pitch(a.angle + turn * s)),
        },
        velocity: time !== t
          ? V.create()
          : key
            ? V.copy(key.velocity)
            : V.scale(
                V.addScaled(
                  V.addScaled(linear, quadratic, 2 * u),
                  cubic,
                  3 * u * u,
                ),
                inverse,
              ),
        acceleration: time !== t
          ? V.create()
          : V.scale(V.addScaled(quadratic, cubic, 3 * u), 2 * inverse * inverse),
        angularVelocity: V.scale(axis, turn * ds * inverse * Q.DEG2RAD),
      };
    },
  };
}
