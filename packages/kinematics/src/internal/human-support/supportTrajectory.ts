import { AutoMovieGeometryGravity as Gravity, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { poseCurve } from "../human-action/poseCurve";
import { pchipSlopes } from "../movement/pchipSlopes";

interface IKey {
  second: number;
  position: Vector;
  stop: boolean;
}

export function supportTrajectory(
  keys: readonly IKey[],
  flights: readonly { start: number; end: number }[],
) {
  const points = keys.map(({ second, position }) => ({ time: second, ...position }));
  const byTime = new Map(points.map((p, i) => [p.time, i]));
  const speeds = new Map<number, number>();
  const airborne = new Set<number>();
  const knots: number[] = [];
  // Drake a09e1934 multibody/benchmarks/free_body/free_body.cc:115-128 and
  // test/multibody_plant_free_body_test.cc:92-117. A Hermite span with the
  // exact end velocities of a ballistic arc reproduces the quadratic.
  for (const { start, end } of flights) {
    const a = byTime.get(start), b = byTime.get(end);
    if (a === undefined || b === undefined || !a || b + 1 >= points.length) return undefined;
    const takeoff = points[a]!, landing = points[b]!;
    const dt = end - start;
    const initial = (landing.y - takeoff.y) / dt + Gravity.STANDARD * dt / 2;
    const final = initial - Gravity.STANDARD * dt;
    const apex = start + initial / Gravity.STANDARD;
    if (!(start < apex && apex < end && points[a - 1]!.y < takeoff.y && points[b + 1]!.y < landing.y))
      return undefined;
    knots.push(apex);
    speeds.set(start, initial);
    speeds.set(end, final);
    airborne.add(start).add(end);
    for (let i = a + 1; i < b; ++i) {
      const p = points[i]!;
      const t = p.time - start;
      const chord = V.prepareLerp(takeoff, landing)(t / dt);
      p.x = chord.x;
      p.z = chord.z;
      p.y = takeoff.y + t * (initial - Gravity.STANDARD * t / 2);
      speeds.set(p.time, initial - Gravity.STANDARD * t);
      airborne.add(p.time);
    }
  }
  // SciPy e29dcb65 scipy/interpolate/_cubic.py:263-307 and
  // tests/test_polyint.py:549-570. A reversal or a hold has zero tangent.
  function axis(name: "x" | "y" | "z") {
    const slopes = pchipSlopes(points, name);
    return poseCurve(points.map((p, i) => ({
      second: p.time, value: p[name],
      velocity: name === "y" && speeds.has(p.time) ? speeds.get(p.time)
        : (!i || i === points.length - 1 || (keys[i]!.stop && !airborne.has(p.time))) ? 0 : slopes[i],
    })));
  }
  const x = axis("x"), y = axis("y"), z = axis("z");
  if (!(x.speed + y.speed + z.speed + x.extent + y.extent + z.extent <= Number.MAX_VALUE)) return undefined;
  // A push must not back up to attain the launch velocity. Check the
  // quadratic derivative at its endpoints and its only possible interior minimum.
  function monotone(i: number, sign: number): boolean {
    const p = points[i]!, q = points[i + 1]!;
    const u = sign * y.at(p.time, false).rate, v = sign * y.at(q.time, true).rate;
    const middle = 3 * sign * (q.y - p.y) / (q.time - p.time) - u - v;
    return u >= 0 && v >= 0 && middle >= -Math.sqrt(u) * Math.sqrt(v);
  }
  for (const { start, end } of flights)
    if (!monotone(byTime.get(start)! - 1, 1) || !monotone(byTime.get(end)!, -1)) return undefined;
  return { knots, at(second: number, left: boolean) {
    const a = x.at(second, left), b = y.at(second, left), c = z.at(second, left);
    return { position: { x: a.value, y: b.value, z: c.value }, velocity: { x: a.rate, y: b.rate, z: c.rate } };
  } };
}
