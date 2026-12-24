import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionRigidShapeShaft,
  IAutoMovieMotionRigidTarget,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import type { IAutoMoviePhysicsMotionPlan } from "@automovie/physics";

import { prepareArc } from "../projectile-flight/prepareArc";

/** Solve for the first target touched by the velocity-aligned tip. */
export function prepareShaft(
  from: Frame, velocity: Vector, start: number, end: number,
  { length, embed }: IAutoMovieMotionRigidShapeShaft, targets: readonly IAutoMovieMotionRigidTarget[],
): IAutoMoviePhysicsMotionPlan | null {
  const gravity: Vector = Gravity.down();
  const arc = prepareArc({
    origin: from.position,
    velocity,
    gravity,
    scope: { start, end },
  });
  if (!arc || !(length >= embed && embed >= 0 && Number.isFinite(length)) ||
      !(V.length(velocity) >
        0) || (!velocity.x &&
        !velocity.z &&
        velocity.y > 0 &&
        arc.at(end).velocity.y <= 0))
    return null;
  const duration: number = end - start;
  const rates: Vector[] = [velocity, V.scale(gravity, duration)];
  function product(a: number[], b: number[]): number[] {
    const result: number[] = new Array<number>(a.length + b.length - 1).fill(0);
    for (const [i, x] of a.entries()) for (const [j, y] of b.entries())
      result[i + j] = result[i + j]! + x * y;
    return result;
  }
  function inner(a: Vector[], b: Vector[]): number[] {
    const result: number[] = new Array<number>(a.length + b.length - 1).fill(0);
    for (const [i, x] of a.entries()) for (const [j, y] of b.entries())
      result[i + j] = result[i + j]! + V.dot(x, y);
    return result;
  }
  const squared = inner(rates, rates);
  let hit: string | undefined;
  let stop: number = end;
  for (const target of targets) {
    const plane = target.type === "plane";
    const origin: Vector = plane ? target.point : target.center;
    if (!target.id || (target.radius !== undefined &&
      !(target.radius > 0 &&
      Number.isFinite(target.radius))) ||
        (plane && !(V.length(target.normal) > 0))) return null;
    const delta = [
      V.subtract(from.position, origin),
      V.scale(velocity, duration),
      V.scale(rates[1]!, duration / 2),
    ];
    // Let D be the nock relative to the target and U the velocity.
    // Substituting D + length U/|U| into either implicit surface gives
    // A |U| + B = 0. Reject the mirrored roots introduced by squaring.
    const a = plane ? inner(delta, [target.normal]) : inner(delta, delta);
    if (!plane) a[0] = a[0]! + length ** 2 - target.radius ** 2;
    const b = (plane ? inner(rates, [target.normal]) : inner(delta, rates))
      .map((n) => n * length * (plane ? 1 : 2));
    const rhs = product(b, b);
    const coefficients = !length
      ? a
      : product(product(a, a), squared).map((x, i) => x - (rhs[i] ?? 0));
    if (!coefficients.every(Number.isFinite)) return null;
    for (const u of Math3.polynomialUnitRoots(coefficients)) {
      const time = start + u * duration;
      if (time > stop || (time === stop && hit)) continue;
      const state = arc.at(time);
      const d = V.subtract(state.position, origin);
      const speed = V.length(state.velocity);
      const axis = V.normalize(state.velocity);
      const p = V.addScaled(d, axis, length);
      const surface = plane ? target.normal : p;
      const normalRate = V.addScaled(
        state.velocity,
        V.addScaled(gravity, axis, -V.dot(axis, gravity)),
        length / speed,
      );
      if (V.dot(normalRate, surface) >= 0) continue;
      if (length && (plane ? V.dot(d, surface) * V.dot(axis, surface)
        : (V.dot(d, d) + length ** 2 - target.radius ** 2) * V.dot(d, axis)) > 0) continue;
      if (plane && target.radius !== undefined && V.length(p) > target.radius)
        continue;
      hit = target.id;
      stop = time;
    }
  }
  const up = Q.rotateVector(from.rotation, { x: 0, y: 1, z: 0 });
  const zero: Vector = { x: 0, y: 0, z: 0 };
  return {
    start,
    end,
    instants: hit
      ? [
          { label: "impact", time: stop },
          { label: "impact:" + hit, time: stop },
        ]
      : [],
    at(time) {
      const state = arc.at(Math.min(time, stop));
      const axis = V.normalize(state.velocity);
      const flying = time >= start && time < stop;
      return {
        transform: {
          position: hit && time >= stop
            ? V.addScaled(state.position, axis, embed)
            : state.position,
          rotation: Q.multiply(
            Rotation.shortestArcBetween(up, axis),
            from.rotation,
          ),
        },
        velocity: flying ? state.velocity : { ...zero },
        acceleration: flying ? { ...gravity } : { ...zero },
        angularVelocity: flying
          ? V.scale(V.cross(axis, gravity), 1 / V.length(state.velocity))
          : { ...zero },
      };
    },
  };
}
