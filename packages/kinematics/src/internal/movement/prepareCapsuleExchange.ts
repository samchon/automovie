import {
  AutoMovieGeometryViolationCollector,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieSoftBodyBoundarySample as Boundary,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerLocated,
  IAutoMovieConstraintError,
  IAutoMovieEntity,
  IAutoMovieIndexedSoftCloth,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionOccurrence,
  IAutoMovieSoftBodyObserver,
  IAutoMovieSoftBodyResolvedAnchor,
  IAutoMovieMotionMoved as Moved,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

import { movementFinding } from "./movementFinding";
import { rigidReader } from "./rigidReader";
import { routeIndex } from "./routeIndex";

/**
 * Fixed-attitude exchange from 1c4241bff8, prepareClothCapsuleExchange.
 *
 * The cloth clock drives both histories through the last requested step,
 * defaulting to the supplied patch's full interval. The capsule translates
 * freely between impulses. Gravity in the material solver acts on the patch.
 */
export function prepareCapsuleExchange(
  occurrence: IAutoMovieMotionOccurrence,
  movement: Context.IData<IAutoMovieMotionMovementRigid>,
  entity: IAutoMovieEntity,
): IAutoMovieMotionMovementOutput["value"] {
  type Result = IAutoMovieMotionMovementOutput["value"];
  const warnings: IAutoMovieCompilerLocated<IAutoMovieConstraintError>[] = [];
  function fail(axis: string, value: unknown, reason: string): Result {
    return {
      success: false,
      value: null,
      warnings,
      errors: [movementFinding(occurrence, axis, value, reason)],
    };
  }
  function finite(point: Vector): boolean {
    return Number.isFinite(point.x) &&
      Number.isFinite(point.y) &&
      Number.isFinite(point.z);
  }
  const { cloth, bodies, end } = movement;
  const source = bodies[0];
  if (!cloth || cloth.domain.type !== "indexed-cloth")
    return fail("cloth.domain", cloth?.domain.type, "The exchange requires world-space indexed cloth.");
  const { start, pins } = cloth;
  if (!source || bodies.length !== 1 || source.shape.type !== "entity" ||
      !("position" in
        source.from) || (source.start ??
        start) !== start || source.fixed ||
      (source.velocity && !("x" in source.velocity)) ||
      (source.spin &&
        (source.spin.x !== 0 ||
        source.spin.y !== 0 ||
        source.spin.z !== 0)) ||
      movement.breaks || movement.planes?.length || movement.targets?.length || movement.wind || movement.watch?.length)
    return fail("bodies", bodies.length, "Supply one freely translating capsule at the cloth's start.");
  const [bone] = entity.rig.bones;
  const [body] = entity.bodies;
  const shape = body?.shapes[0];
  if (entity.rig.bones.length !== 1 || bone?.parent !== null || bone.joint.type !== "fixed" ||
      entity.bodies.length !== 1 || !body?.body || body.link !== bone.bone || body.shapes.length !== 1 ||
      shape?.kind !== "capsule" || !(shape.radius > 0 && shape.halfLength >= 0 &&
      body.body.mass > 0 && [shape.radius, shape.halfLength, body.body.mass].every(Number.isFinite)))
    return fail("bodies.0.model", entity.id, "Use a fixed root with one positive-mass capsule.");
  const { mass } = body.body;
  const initial: Vector = { ...source.from.position };
  const rotation = { ...source.from.rotation };
  const zero: Vector = { x: 0, y: 0, z: 0 };
  let velocity: Vector = V.add(source.velocity ?? zero, source.carrier ?? zero);
  const checks = new AutoMovieGeometryViolationCollector();
  checks.unitQuaternion("from.rotation", rotation, "root");
  checks.unitQuaternion("shape.rotation", shape.transform.rotation, "capsule");
  if (checks.items.length || !finite(initial) || !finite(velocity) || !finite(rotation) ||
      !Number.isFinite(rotation.w) || !finite(shape.transform.rotation) || !Number.isFinite(shape.transform.rotation.w))
    return fail("bodies.0", entity.id, "Use finite motion and unit root and capsule rotations.");
  const domain = structuredClone(cloth.domain) as IAutoMovieIndexedSoftCloth;
  const validation = Soft.prepareIndexedSoftClothDomain(domain);
  function locate(
    issue: IAutoMovieConstraintError,
  ): IAutoMovieCompilerLocated<IAutoMovieConstraintError> {
    return {
      ...issue,
      sources: [],
      iterations: occurrence.iterations,
      segments: [...occurrence.path, "cloth", "domain", issue.path],
    };
  }
  for (const issue of validation.warnings ?? []) warnings.push(locate(issue));
  if (!validation.success)
    return { success: false, value: null, warnings, errors: validation.errors.map(locate) };
  if (
    domain.anchors.length ||
    domain.states.length ||
    domain.colliders.length ||
    domain.contact
  )
    return fail("cloth.domain", domain.id, "Only exchange pins and the frictionless capsule can constrain this patch.");
  const { fixedStepDuration: dt, maxSteps } = domain.solver;
  const until: number = end ?? start + maxSteps * dt;
  if (
    !(Number.isFinite(start) &&
    Number.isFinite(until) &&
    until > start &&
    until <= start + maxSteps * dt)
  )
    return fail("end", until, "The exchange must fit the cloth clock.");
  const times: number[] = [start];
  for (let step: number = 1; step <= maxSteps; ++step) {
    const time: number = start + step * dt;
    if (time > until) break;
    if (!(time >
      times[step -
      1]!))
      return fail("cloth.start", start, "Adjacent steps need distinct film times.");
    times.push(time);
  }
  const anchors: IAutoMovieSoftBodyResolvedAnchor[] = [];
  const held: Set<number> = new Set();
  if (!pins.length || pins.length >= domain.mass.length)
    return fail("cloth.pins", pins.length, "Leave at least one particle held and one free.");
  for (const [i, { particle, target }] of pins.entries()) {
    if (typeof particle !== "number" || !Number.isInteger(particle) || particle < 0 ||
        particle >= domain.mass.length || held.has(particle) || (target &&
          target.type !== "world"))
      return fail("cloth.pins." + i, particle, "Each fixed pin needs a distinct particle and a world or rest target.");
    held.add(particle);
    const offset: number = particle * 3;
    const point: Vector = target?.transform.position ??
      { x: domain.rest[offset]!, y: domain.rest[offset + 1]!, z: domain.rest[offset + 2]! };
    if (!finite(point))
      return fail("cloth.pins." + i, point, "A pin needs a finite position.");
    anchors.push({ particle, position: point });
  }
  const frames: Moved.ICloth[] = [];
  const positions: Vector[] = [zero];
  function index(time: number): number {
    return routeIndex(times, time, (key: number): number => key);
  }
  function root(time: number): Frame {
    return {
      rotation: { ...rotation },
      position: { ...positions[index(time)]! },
    };
  }
  const prop = rigidReader(entity, start, until, [], root);
  // Measure the fixed offset about the origin before applying any translation.
  const link = prop?.frame("link", bone.bone, start);
  if (!prop || !link)
    return fail("bodies.0.model", entity.id, "The capsule root must resolve in its rig.");
  const place = Rigid.preparePoint(Rigid.prepareCompose(link)(shape.transform));
  const a: Vector = place({ ...zero, y: -shape.halfLength });
  const b: Vector = place({ ...zero, y: shape.halfLength });
  if (!finite(a) || !finite(b))
    return fail("bodies.0.model", entity.id, "The capsule endpoints must be finite.");
  const { radius, id } = shape;
  positions[0] = initial;
  let position: Vector = initial;
  function boundary(step: number): Boundary {
    const from: Vector = V.add(position, a);
    const to: Vector = V.add(position, b);
    if (!finite(from) || !finite(to))
      throw new RangeError("The capsule endpoints overflowed.");
    return { step, anchors, capsules: [{ id, from, to, radius }] };
  }
  const observer: IAutoMovieSoftBodyObserver = {
    step(step, points) {
      if (!points.every(Number.isFinite))
        throw new RangeError("The cloth positions overflowed.");
      frames.push({ step, positions: Object.freeze(Array.from(points)) });
    },
    capsuleImpulses(_step, reactions) {
      // Box2D 8c661469c9 src/body.c L912-931, ApplyLinearImpulseToCenter.
      const impulse = reactions[0]?.impulse;
      if (impulse)
        velocity = V.add(velocity, { x: impulse.x / mass, y: impulse.y / mass, z: impulse.z / mass });
    },
  };
  try {
    const distance = Math3.preparePointSegmentDistance(a, b);
    const run = validation.value.prepareStepWithBoundaries(null, [id])(
      boundary(0),
    );
    const points = run.read().positions;
    for (let i: number = 0; i < points.length; i += 3)
      if (
        !(distance(V.subtract({ x: points[i]!, y: points[i + 1]!, z: points[i + 2]! }, position)) >=
        radius)
      )
        return fail("bodies.0.from", i / 3, "The capsule starts inside a cloth particle.");
    frames.push({ step: 0, positions: Object.freeze(points) });
    for (let step: number = 1; step < times.length; ++step) {
      position = V.addScaled(position, velocity, dt);
      if (!finite(position))
        return fail("bodies.0", step, "The capsule position overflowed.");
      for (const pin of anchors)
        if (!(distance(V.subtract(pin.position, position)) >= radius))
          return fail("cloth.pins", pin.particle, "The capsule intersects a fixed pin.");
      run.advance(boundary(step), observer);
      if (!finite(velocity))
        return fail("bodies.0", step, "The capsule reaction overflowed.");
      positions.push(position);
    }
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return fail("cloth", domain.id, error.message);
  }
  return {
    success: true,
    warnings,
    value: {
      bodies: [prop],
      cloth: (time: number): Moved.ICloth => ({ ...frames[index(time)]! }),
    },
  };
}
