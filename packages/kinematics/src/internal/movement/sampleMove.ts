import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IAutoMovieMotionProfile } from "@automovie/interface";

import { readJerkMove } from "../path-timing/readJerkMove";
import type { IEntityClock } from "./IEntityClock";
import { readLever } from "./readLever";

const jerk = AutoMovieGeometryMotionSampling.prepareMinimumJerk();

export function sampleMove(
  move: IEntityClock.IMove,
  time: number,
): IAutoMovieMotionProfile.IState {
  const { start, end, from, to, shape } = move;
  if (time < start) return { value: from, rate: 0, acceleration: 0 };
  if (time >= end) return { value: to, rate: 0, acceleration: 0 };
  const duration = end - start;
  const dt = time - start;
  const u = dt / duration;
  const delta = to - from;
  switch (shape.type) {
    case "released":
      return time < shape.release
        ? sampleMove(shape.drive, time)
        : {
            value: shape.value + (time - shape.release) * shape.rate,
            rate: shape.rate,
            acceleration: 0,
          };
    case "harmonic": {
      const omega: number = Math.PI / duration;
      const cosine: number = Math.cos(omega * dt);
      return {
        value: from + delta * (1 - cosine) / 2,
        rate: delta * omega * Math.sin(omega * dt) / 2,
        acceleration: delta * omega * omega * cosine / 2,
      };
    }
    case "lever":
      return readLever(shape, dt);
    case "rate": {
      const rate: number = (1 - u) * shape.initial + u * shape.final;
      return {
        value: from + dt * (shape.initial / 2 + rate / 2),
        rate,
        acceleration: (shape.final - shape.initial) / duration,
      };
    }
    case "linear":
      return {
        value: (1 - u) * from + u * to,
        rate: delta / duration,
        acceleration: 0,
      };
    case "minimum-jerk": {
      const { s, ds, dds } = jerk.profile(u);
      return {
        value: from + delta * s,
        rate: delta * ds / duration,
        acceleration: delta * dds / duration / duration,
      };
    }
    case "jerk-limited": {
      const sample = readJerkMove(shape.profile, dt)!;
      return {
        value: sample.position,
        rate: sample.velocity,
        acceleration: sample.acceleration,
      };
    }
    case "trapezoid": {
      const t = Math.min(dt, end - time);
      const sign = Math.sign(delta);
      const v = sign * shape.peak;
      const covered = t < shape.ramp
        ? v * t / shape.ramp * t / 2
        : v * (t - shape.ramp / 2);
      return {
        value: u < 0.5 ? from + covered : to - covered,
        rate: v * Math.min(1, t / shape.ramp),
        acceleration: t >= shape.ramp ? 0 : (u < 0.5 ? v : -v) / shape.ramp,
      };
    }
    case "braked":
      return {
        value: from + delta * u * (2 - u),
        rate: 2 * delta * (1 - u) / duration,
        acceleration: -2 * delta / duration / duration,
      };
    case "damped": {
      const w = 2 * Math.PI * shape.frequency;
      const x = w * dt;
      const a = delta * Math.exp(-x);
      if (!a) return { value: to, rate: 0, acceleration: 0 };
      return {
        value: to - a * (1 + x),
        rate: a * x * w,
        acceleration: a * (1 - x) * w * w,
      };
    }
  }
}
