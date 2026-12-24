import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionSupportPlane,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMoviePhysicsProp as Prop,
  type IAutoMoviePhysicsMotionPlan,
} from "@automovie/physics";

/** Fall at fixed attitude, then let the support absorb normal momentum. */
export function prepareUpright(
  from: IAutoMovieRigidTransform,
  velocity: IAutoMovieVector3,
  plane: IAutoMovieMotionSupportPlane,
  start: number,
  end: number,
  bottom: number = 0,
): IAutoMoviePhysicsMotionPlan | null {
  const { point, normal, friction } = plane;
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const surface: Prop.ISurface = {
    point,
    normal,
    friction: friction ?? 0,
    resistance: 0,
  };
  const level: boolean = normal.x === 0 && normal.z === 0;
  if (!(normal.y > 0 && end > start && surface.friction >= 0) ||
      ![start, end - start, bottom, surface.friction, ...Object.values(velocity),
        ...Object.values(from.position), ...Object.values(point), ...Object.values(normal)].every(Number.isFinite))
    return null;
  if (!level) {
    if (bottom !== 0 || friction === undefined ||
        Vector.dot(Vector.subtract(from.position, point), normal) !== 0) return null;
    const slide = Prop.slide({ from, velocity, start, end, surface });
    return slide.success ? slide.value : null;
  }
  const floor: number = point.y - bottom;
  const height: number = from.position.y - floor;
  if (!(height >= 0)) return null;
  // Positive root of h + vy*t - g*t²/2, rationalized for downward launches.
  const g: number = Gravity.STANDARD;
  const approach: number = velocity.y === 0
    ? 0
    : Math.hypot(velocity.y, Math.sqrt(height) * Math.sqrt(2 * g));
  const flight: number = velocity.y < 0
    ? height / (approach / 2 - velocity.y / 2)
    : velocity.y === 0
      ? Math.sqrt(2 * height / g)
      : approach / g + velocity.y / g;
  const landing: number = start + flight;
  if (
    !Number.isFinite(landing) ||
    ((height > 0 ||
    velocity.y > 0) &&
    landing === start)
  )
    return null;
  const position: IAutoMovieVector3 = Vector.addScaled(
    from.position,
    velocity,
    Math.min(flight, end - start),
  );
  position.y = floor;
  if (!Object.values(position).every(Number.isFinite)) return null;
  const impact: IAutoMovieRigidTransform = {
    position,
    rotation: from.rotation,
  };
  const slide = landing < end && friction !== undefined
    ? Prop.slide({
        from: impact,
        velocity: { ...velocity, y: 0 },
        start: landing,
        end,
        surface,
      })
    : undefined;
  if (slide && !slide.success) return null;
  const sliding = slide?.value;
  const settled: number = sliding?.end ?? landing;
  const stop: number = Math.min(end, settled);
  const instants = landing > end ? [] : [{ label: "landing", time: landing }];
  if (sliding)
    instants.push(...sliding.instants.filter(({ time }) => time <= end));
  else if (
    landing <= end &&
    (friction === undefined ||
    (velocity.x === 0 &&
    velocity.z === 0))
  )
    instants.push({ label: "rest", time: landing });
  function at(time: number): IAutoMovieMotionFrameSample {
    const t: number = Math.min(time, stop);
    if (t >= landing && sliding) {
      const sample = sliding.at(t);
      if (time <= stop) return sample;
      return {
        transform: sample.transform,
        velocity: { ...zero },
        acceleration: { ...zero },
        angularVelocity: { ...zero },
      };
    }
    const elapsed: number = Math.max(0, t - start);
    const flying: boolean = time >= start && time < landing && time < end;
    const p: IAutoMovieVector3 = t >= landing
      ? { ...position }
      : Vector.addScaled(from.position, velocity, elapsed);
    if (t < landing) p.y -= (g / 2 * elapsed) * elapsed;
    return {
      transform: { position: p, rotation: { ...from.rotation } },
      velocity: flying
        ? { ...velocity, y: velocity.y - g * elapsed }
        : { ...zero },
      acceleration: flying ? Gravity.down() : { ...zero },
      angularVelocity: { ...zero },
    };
  }
  if (!Object.values(at(stop).transform.position).every(Number.isFinite))
    return null;
  return { start, end: stop, instants, at };
}
