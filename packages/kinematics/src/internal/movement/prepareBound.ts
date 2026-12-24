import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionRigidShapeRound,
  IAutoMovieMotionRigidShapeUpright,
  IAutoMovieMotionSupportPlane,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import {
  AutoMoviePhysicsPhysicalAirOperations as Air,
  AutoMoviePhysicsProp as Prop,
  type IAutoMoviePhysicsMotionPlan as Plan,
} from "@automovie/physics";

import { prepareArc } from "../projectile-flight/prepareArc";

/** Sum the geometric sequence of normal returns on a level support. */
export function prepareBound(
  from: Frame, velocity: Vector, start: number, end: number,
  shape: IAutoMovieMotionRigidShapeRound | IAutoMovieMotionRigidShapeUpright,
  plane: IAutoMovieMotionSupportPlane,
): Plan | null {
  const { restitution: e = 0, friction, resistance = 0, normal, point } = plane;
  const round = shape.type === "round" ? shape : undefined;
  const radius: number = round?.radius ?? 0;
  if (!(e >= 0 && e <= 1 && normal.y > 0 && !normal.x && !normal.z) ||
      (round &&
        (!(radius > 0 &&
        round.gyration > 0) ||
        round.axis))) return null;
  const gravity = Gravity.down();
  const launch = {
    origin: from.position,
    gravity,
    scope: { start, end },
    velocity,
    radius,
  };
  const arc = prepareArc(launch);
  if (!arc) return null;
  const zero: Vector = { x: 0, y: 0, z: 0 };
  const level: number = point.y + radius;
  const hit = Air.resolvePlaneImpact(
    launch,
    arc,
    { ...plane, id: "floor", velocity: zero },
    from.position.y - level,
  );
  if (typeof hit === "string") return null;
  const flat = { ...velocity, y: 0 };
  const spin = round
    ? V.scale({ x: flat.z, y: 0, z: -flat.x }, 1 / radius)
    : zero;
  const speed = V.length(spin);
  if (!Number.isFinite(speed * (end - start) / Q.DEG2RAD)) return null;
  const turn = speed ? Q.prepareAxisAngle(V.normalize(spin)) : undefined;
  const rotation = (t: number) => turn
    ? Q.multiply(turn((t - start) * speed / Q.DEG2RAD), from.rotation)
    : { ...from.rotation };
  const impact: number = hit?.time ?? Infinity;
  const rise: number = hit ? -hit.before.velocity.y * e : 0;
  const period: number = 2 * rise / Gravity.STANDARD;
  const duration: number = e === 1 ? Infinity : period / (1 - e);
  const settled: number = impact + duration;
  if (Number.isNaN(settled) || (period &&
    !(impact + period >
    impact)))
    return null;
  // Without slip there is no tangent impulse. The upright point, unlike
  // the round body, can slide only after an inelastic landing.
  if (!round && e && friction && V.length(flat)) return null;
  const instants = hit ? [{ label: "landing", time: impact }] : [];
  let supported: Plan | undefined;
  if (settled < end) {
    const contact = {
      position: {
        ...V.addScaled(from.position, flat, settled - start),
        y: level,
      },
      rotation: rotation(settled),
    };
    if (friction === undefined) instants.push({ label: "rest", time: settled });
    else {
      const options = {
        from: contact,
        velocity: flat,
        start: settled,
        end,
        surface: { point, normal, friction, resistance },
      };
      const next = round
        ? Prop.roll({ ...round, ...options })
        : Prop.slide(options);
      if (!next.success) return null;
      supported = next.value;
      instants.push(...supported.instants.filter(({ time }) => time <= end));
    }
  }
  return { start, end, instants, at(time) {
    const t = Math.max(start, Math.min(end, time));
    if (supported && t >= settled) return supported.at(t);
    const state = arc.at(Math.min(t, impact));
    if (t >= impact) {
      const elapsed = Math.min(t, settled) - impact;
      state.position = { ...V.addScaled(from.position, flat, Math.min(t, settled) - start), y: level };
      state.velocity = { ...flat };
      if (t < settled) {
        // Drake a09e1934 examples/bouncing_ball/bouncing_ball.h:106-130.
        // The nth departure is at duration*(1-e^n) after impact.
        const k = e === 1 ? Math.floor(elapsed / period) : Math.floor(Math.log1p(-elapsed / duration) / Math.log(e));
        const ratio = e === 1 ? 1 : Math3.pow(e, k);
        const dt = e === 1 ? elapsed % period : Math.max(0, elapsed - duration * (1 - ratio));
        state.position.y += Math.max(0, dt * (rise * ratio - Gravity.STANDARD * dt / 2));
        state.velocity.y = rise * ratio - Gravity.STANDARD * dt;
      }
    }
    const moving = time >= start && time < end && t < settled;
    return { transform: { position: state.position, rotation: rotation(Math.min(t, settled)) },
      velocity: moving ? state.velocity : { ...zero }, angularVelocity: moving ? { ...spin } : { ...zero },
      acceleration: moving ? { ...gravity } : { ...zero } };
  } };
}
