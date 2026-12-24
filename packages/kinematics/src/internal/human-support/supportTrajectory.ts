import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as V,
  type AutoMovieGeometryMotionSampling as Sampling,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { poseCurve } from "../human-action/poseCurve";
import { pchipSlopes } from "../movement/pchipSlopes";

export function supportTrajectory(
  keys: readonly IKey[],
  flights: readonly { start: number; end: number }[],
  rest?: Sampling.IMinimumJerk,
) {
  if (rest && flights.length) return undefined;
  const points: (Vector & { time: number; stop: boolean })[] = [];
  const byTime = new Map(keys.map((p, i) => [p.second, i]));
  const speeds = new Map<number, number>();
  const transitions: number[] = [];
  const knots: number[] = [];
  // Drake a09e1934 multibody/benchmarks/free_body/free_body.cc:115-128 and
  // test/multibody_plant_free_body_test.cc:92-117. A Hermite span with the
  // exact end velocities of a ballistic arc reproduces the quadratic.
  for (let i = 0; i < keys.length; ++i) {
    const { second, stop, position: takeoff } = keys[i]!;
    points.push({ time: second, stop, ...takeoff });
    const flight = flights[transitions.length];
    if (!flight || flight.start !== second) continue;
    const { start, end } = flight;
    const b = byTime.get(end);
    if (b === undefined || !i || b + 1 >= keys.length) return undefined;
    const landing = keys[b]!.position;
    const dt = end - start;
    const initial = (landing.y - takeoff.y) / dt + Gravity.STANDARD * dt / 2;
    const final = initial - Gravity.STANDARD * dt;
    const apex = start + initial / Gravity.STANDARD;
    if (
      !(start < apex &&
      apex < end &&
      keys[i -
      1]!.position.y < takeoff.y &&
      keys[b +
      1]!.position.y < landing.y)
    )
      return undefined;
    // Interior posture keys affect the limbs only. Use the chord at the
    // actual apex to form both horizontal secants, including on a raised landing.
    const chord = V.prepareLerp(takeoff, landing)((apex - start) / dt);
    transitions.push(points.length - 1);
    points.push({
      ...chord,
      time: apex,
      stop: false,
      y: takeoff.y + initial ** 2 / (2 * Gravity.STANDARD),
    });
    knots.push(apex);
    speeds.set(start, initial);
    speeds.set(apex, 0);
    speeds.set(end, final);
    i = b - 1;
  }
  if (transitions.length !== flights.length) return undefined;
  // SciPy e29dcb65 scipy/interpolate/_cubic.py:263-307 and
  // tests/test_polyint.py:549-570. A reversal or a hold has zero tangent.
  function axis(name: "x" | "y" | "z") {
    if (rest)
      return poseCurve(points.map((p) => ({ second: p.time, value: p[name] })), rest);
    const slopes = pchipSlopes(points, name);
    return poseCurve(
      points.map((p, i) => ({
        second: p.time,
        value: p[name],
        velocity: name === "y" && speeds.has(p.time)
          ? speeds.get(p.time)
          : (!i || i === points.length - 1 || p.stop)
            ? 0
            : slopes[i],
      })),
    );
  }
  const x = axis("x"), y = axis("y"), z = axis("z");
  if (
    !(x.speed + y.speed + z.speed + x.extent + y.extent + z.extent <=
    Number.MAX_VALUE)
  )
    return undefined;
  // A push must not back up to attain the launch velocity. Check the
  // quadratic derivative at its endpoints and its only possible interior minimum.
  function monotone(i: number, sign: number): boolean {
    const p = points[i]!, q = points[i + 1]!;
    const u = sign *
      y.at(p.time, false).rate, v = sign *
      y.at(q.time, true).rate;
    const middle = 3 * sign * (q.y - p.y) / (q.time - p.time) - u - v;
    return u >= 0 && v >= 0 && middle >= -Math.sqrt(u) * Math.sqrt(v);
  }
  for (const launch of transitions)
    if (!monotone(launch - 1, 1) || !monotone(launch + 2, -1)) return undefined;
  return {
    knots,
    at(second: number, left: boolean) {
      const a = x.at(second, left), b = y.at(second, left), c = z.at(
        second,
        left,
      );
      return {
        position: { x: a.value, y: b.value, z: c.value },
        velocity: { x: a.rate, y: b.rate, z: c.rate },
      };
    },
  };
}

interface IKey {
  second: number;
  position: Vector;
  stop: boolean;
}
