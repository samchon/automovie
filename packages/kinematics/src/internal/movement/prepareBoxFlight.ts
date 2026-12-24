import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionRigidShapeRound,
  IAutoMovieMotionRigidShapeUpright,
  IAutoMovieMotionSupportPlane as Plane,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import type { IAutoMoviePhysicsMotionPlan as Plan } from "@automovie/physics";

import { prepareBound } from "./prepareBound";

/** Independent normal impulses on a level bed and smooth perpendicular walls. */
export function prepareBoxFlight(
  from: Frame, velocity: Vector, start: number, end: number,
  shape: IAutoMovieMotionRigidShapeRound | IAutoMovieMotionRigidShapeUpright,
  planes: readonly Plane[], angular?: Vector,
): Plan | null {
  const round = shape.type === "round" ? shape : undefined;
  const radius = round?.radius ?? 0;
  const zero = { x: 0, y: 0, z: 0 };
  if (round && (!(radius > 0 && round.gyration > 0) || round.axis)) return null;
  const floor = planes.find(({ normal }) => normal.y > 0);
  if (!floor || floor.normal.x || floor.normal.z || floor.friction || floor.resistance ||
      !Number.isFinite(floor.normal.y) || !Number.isFinite(floor.point.y) ||
      !((floor.restitution ??
        0) >= 0 &&
        (floor.restitution ??
        0) <= 1)) return null;
  const walls = planes.filter((plane) => plane !== floor);
  for (const { point, normal, restitution = 0, friction, resistance } of walls) {
    if (normal.y || !!normal.x === !!normal.z || friction || resistance ||
        !(restitution >= 0 && restitution <= 1) ||
        ![...Object.values(point), ...Object.values(normal)].every(Number.isFinite)) return null;
  }
  const x = axis("x");
  const z = axis("z");
  if (!x || !z) return null;
  const level = floor.point.y + radius;
  const down = from.position.y === level && !velocity.y
    ? null
    : prepareBound(
        {
          position: { ...zero, y: from.position.y - radius },
          rotation: from.rotation,
        },
        { ...zero, y: velocity.y },
        start,
        end,
        { type: "upright" },
        { ...floor, friction: undefined },
      );
  if (!down && (from.position.y !== level || velocity.y)) return null;
  const stop = floor.friction === undefined
    ? (down?.instants.find(({ label }) => label === "rest")?.time ?? end)
    : end;
  const spin = angular ??
    (round ? V.scale({ x: velocity.z, y: 0, z: -velocity.x }, 1 / radius) : zero);
  const speed = V.length(spin);
  if (!Number.isFinite(speed * (end - start) / Q.DEG2RAD)) return null;
  const turn = speed ? Q.prepareAxisAngle(V.normalize(spin)) : undefined;
  return {
    start,
    end,
    instants: down?.instants.filter(({ label }) => label !== "rest" || floor.friction === undefined) ?? [],
    at(time) {
      const duration = Math.min(stop, Math.max(start, time)) - start;
      const a = x(duration);
      const b = z(duration);
      const y = down?.at(time);
      const moving = time >= start && time < stop;
      return {
        transform: {
          position: {
            x: a.point,
            y: y ? y.transform.position.y + radius : level,
            z: b.point,
          },
          rotation: turn
            ? Q.multiply(turn(speed * duration / Q.DEG2RAD), from.rotation)
            : { ...from.rotation },
        },
        velocity: moving
          ? { x: a.speed, y: y?.velocity.y ?? 0, z: b.speed }
          : { ...zero },
        angularVelocity: moving ? { ...spin } : { ...zero },
        acceleration: y?.acceleration ?? { ...zero },
      };
    },
  };

  function axis(key: "x" | "z") {
    const origin = from.position[key];
    const initial = velocity[key];
    const free = (t: number) => ({
      point: origin + t * initial,
      speed: initial,
    });
    if (!Number.isFinite(free(end - start).point)) return null;
    let near: Plane | undefined;
    let far: Plane | undefined;
    for (const wall of walls) if (wall.normal[key]) {
      if (Math.sign(wall.normal[key]) * (origin -
        wall.point[key]) < radius)
        return null;
      if (!initial) continue;
      if (Math.sign(wall.normal[key]) === Math.sign(initial)) {
        if (far) return null;
        far = wall;
      } else {
        if (near) return null;
        near = wall;
      }
    }
    if (!near || !initial) return free;
    const first = near.point[key] - Math.sign(initial) * radius;
    const hit = (first - origin) / initial;
    if (hit > end - start) return free;
    const e = near.restitution ?? 0;
    const outgoing = -initial * e;
    if (!far || !e)
      return (t: number) => t < hit ? free(t) : { point: first + outgoing * (t - hit), speed: outgoing };
    if ((far.restitution ?? 0) !== e) return null;
    const second = far.point[key] + Math.sign(initial) * radius;
    const span = (second - first) / outgoing;
    if (
      !(span > 0 &&
      Number.isFinite(span) &&
      (end -
      start) / span < Number.MAX_SAFE_INTEGER)
    )
      return null;
    // Each traverse takes 1/e times as long as the last. Invert their
    // geometric sum to select the right-continuous leg in constant time.
    const growth = (1 - e) / e;
    const log = Math.log1p(growth);
    if (!Number.isFinite(growth * ((end - start) / span))) return null;
    return (t: number) => {
      if (t < hit) return free(t);
      const units = (t - hit) / span;
      const k = Math.floor(e === 1 ? units : Math.log1p(growth * units) / log);
      const elapsed = e === 1 ? k : Math.expm1(k * log) / growth;
      const speed = (k % 2 ? -outgoing : outgoing) * Math.exp(-k * log);
      const point = (k % 2 ? second : first) +
        speed * (span *
        (units -
        elapsed));
      return {
        point: Math.min(
          Math.max(first, second),
          Math.max(Math.min(first, second), point),
        ),
        speed,
      };
    };
  }
}
