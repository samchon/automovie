import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Turning,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieEnvironmentCollisionShape as Shape,
  IAutoMovieMotionFlightReader as Flight,
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieProjectileState as State,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { ICarriedMotion } from "./ICarriedMotion";
import type { IFlightBody } from "./IFlightBody";
import type { IFloor } from "./IFloor";
import type { ITrajectory } from "./ITrajectory";
import { firstLanding } from "./firstLanding";
import { prepareArc } from "./prepareArc";
import { prepareDragArc } from "./prepareDragArc";
import { prepareRollLeg } from "./prepareRollLeg";

/** Fly a released body, and bounce and roll it on the ground that it meets. */
export function prepareTrajectory(
  launch: Launch,
  body: IFlightBody,
  release: Reader.IInteraction,
  end: number,
  floor?: IFloor,
  carried?: Pick<ICarriedMotion, "centre" | "angular">,
): IAutoMovieResult<ITrajectory, IAutoMovieCompilerFinding, null> {
  type Ratio = IAutoMovieResult<number, IAutoMovieCompilerFinding, null>;
  const { sphere, attitude, rotation, prop } = launch;
  if (!rotation) return motionFailure("motion.flight", "reference", prop, "a displayed release rotation",
    "The world frame is missing at release.");
  if (floor && !sphere) return motionFailure("motion.flight", "service", prop,
    "one measured spherical collision shape", "The swept prop requires a supported collider in this environment.");
  // The arc carries the sphere's centre, or the point a released body turns about.
  const centre: Vector | undefined = sphere?.centre ?? carried?.centre;
  const offset: Vector | undefined = centre && Q.rotateVector(rotation, centre);
  const spin: ((angle: number) => Rotation) | undefined = attitude?.kind === "spin" ? Q.prepareAxisAngle(attitude.axis) : undefined;
  const interactions: Reader.IInteraction[] = [release];
  const arcs: Flight[] = [];
  let dragSpeedBound: number | undefined;
  const gravity: Vector = Gravity.down();
  const zero: Vector = { x: 0, y: 0, z: 0 };
  let start: number = release.filmSecond;
  let origin: Vector = offset ? V.add(launch.point, offset) : launch.point;
  let velocity: Vector = launch.velocity;
  let angular: Vector = carried?.angular ?? zero;
  let ratio: Ratio | undefined;
  const frictions: Map<string, Ratio> = new Map();

  function gyration(): Ratio {
    ratio ??= body.inertia?.() ?? motionFailure("motion.flight", "reference", prop,
      "the sphere's measured inertia ratio", "A tangential contact changes both speed and spin.");
    return ratio;
  }

  // A model's prebound pair can refer to another support. Resolve the actual
  // contacted finish once, and only when there is tangential motion.
  function friction(shape: Shape | undefined): Ratio {
    if (sphere?.tangentialFriction !== undefined) return { success: true, value: sphere.tangentialFriction };
    if (!shape) return motionFailure("motion.flight", "reference", prop, "a registered material pair",
      "Tangential motion needs a measured ground finish.");
    const known: Ratio = frictions.get(shape.id) ?? body.friction?.(shape) ?? motionFailure("motion.flight",
      "reference", shape.id, "kinetic friction for this material pair", "The incident sphere has a tangential rate.");
    frictions.set(shape.id, known);
    return known;
  }

  /** The part of a vector along the plane. */
  function along(value: Vector, normal: Vector): Vector {
    return V.addScaled(value, normal, -V.dot(value, normal));
  }

  function moves(value: Vector): boolean {
    return value.x !== 0 || value.y !== 0 || value.z !== 0;
  }

  /** Stay on the plane from `start`, rolling where a speed, a spin or a slope asks for it. */
  function support(shape: Shape | undefined, point: Vector, normal: Vector): Ratio {
    const level: boolean = normal.x === 0 && normal.z === 0;
    const rolls: boolean = !level || moves(velocity) || moves(along(angular, normal));
    const position: Vector = origin;
    if (!rolls) {
      arcs.push({ interval: { start, end }, at: () => ({ position: { ...position }, velocity: { ...zero } }) });
      return { success: true, value: 0 };
    }
    if (!shape || !floor || !sphere) return motionFailure("motion.flight", "reference", prop,
      "a registered ground patch", "A roll needs the measured finish and the edge of its ground.");
    const resistance: number | undefined = body.body?.contact?.rolling;
    if (resistance === undefined) return motionFailure("motion.flight", "reference", prop,
      "a measured contact.rolling", "Nothing states how soon the rolling body comes to rest.");
    const inertia: Ratio = gyration();
    if (!inertia.success) return inertia;
    const pair: Ratio = friction(shape);
    if (!pair.success) return pair;
    const leg: ReturnType<typeof prepareRollLeg> = prepareRollLeg(prop, floor, shape, {
      radius: sphere.radius, gyration: inertia.value, from: { position, rotation: rotation! }, velocity, spin: angular,
      surface: { point, normal, friction: pair.value, resistance }, start, end,
    });
    if (!leg.success) return leg;
    arcs.push(leg.value);
    return { success: true, value: 1 };
  }

  for (;;) {
    const path: Parameters<typeof prepareArc>[0] = { origin, velocity, gravity, scope: { start, end } };
    const dragged = body.body?.drag && end !== start
      ? prepareDragArc(path, body.body.drag, body.body.mass) : undefined;
    const arc = dragged === undefined ? prepareArc(path) : dragged;
    if (dragged && !arcs.length) dragSpeedBound = dragged.path.fastest;
    if (!arc) return motionFailure("motion.flight", "range", prop, "a finite trajectory",
      "The arc exceeds the available range on the film clock.");
    arcs.push(arc);
    if (!sphere || (!floor && !launch.rebound)) break;
    const result = floor && firstLanding(floor, { ...path, radius: sphere.radius }, arc);
    if (result && !result.success) return result;
    const shape: Shape | undefined = result?.value?.shape;
    // A grounded performer may supply a measured support plane even in a
    // performance without an environment. Never bypass placed geometry.
    const plane = !floor && launch.rebound;
    // As on a placed patch, a departing sphere starts on the plane, and the
    // rounding of its own height must not turn the departure into an overlap.
    const measured: number = plane ? origin.y - (plane.floor + sphere.radius) : 0;
    const rounding: number = plane ? 8 * Number.EPSILON * (Math.abs(origin.y) + Math.abs(plane.floor) + sphere.radius) : 0;
    const impact = plane ? Air.resolvePlaneImpact({ ...path, radius: sphere.radius }, arc, {
      id: "ground", point: { ...zero, y: plane.floor }, normal: { ...zero, y: 1 }, velocity: zero,
    }, Math.abs(measured) <= rounding ? 0 : measured) : result?.value?.impact;
    if (typeof impact === "string") return motionFailure("motion.flight", "range", prop,
      "an isolated ground contact", impact);
    if (!impact) break;
    const { time, before, normal, point } = impact;
    const incoming: Vector = before.velocity;
    const approach: number = V.dot(incoming, normal);
    if (approach > 0 || (approach === 0 && (time !== start || V.dot(velocity, normal) !== 0)))
      return motionFailure("motion.flight", "range", prop, "a descending arrival",
        "The film clock cannot separate approach from departure.");
    // The time of the contact is rounded, and the height read there with it. The
    // sphere leaves from where it touches the plane.
    origin = plane ? { ...before.position, y: plane.floor + sphere.radius } : before.position;
    start = time;
    const contact: NonNullable<IFlightBody["body"]>["contact"] = body.body?.contact;
    let outcome: "stick" | "bounce" | "roll" = "roll";
    if (approach < 0) {
      const restitution: number | undefined = body.body?.restitution;
      if (restitution === undefined || restitution < 0 || restitution > 1)
        return motionFailure("motion.flight", "reference", prop, "measured normal restitution",
          "The body has no admitted contact response.");
      if (contact?.fracture !== undefined || contact?.passLoss !== undefined ||
          contact?.embed !== undefined || contact?.glance !== undefined)
        return motionFailure("motion.flight", "service", prop, "a non-destructive sphere contact",
          "The declared impact outcome needs a separate material law.");
      // Drake a09e1934 examples/bouncing_ball/bouncing_ball.h:106-130,
      // test/bouncing_ball_test.cc:17-73,159-220. A purely normal impact
      // requires neither a tangent material pair nor an inertia estimate.
      if (!moves(along(incoming, normal)) && !moves(along(angular, normal)))
        velocity = V.scale(normal, -restitution * approach);
      else {
        const pair: Ratio = friction(shape);
        if (!pair.success) return pair;
        const inertia: Ratio = gyration();
        if (!inertia.success) return inertia;
        const response: ReturnType<typeof Air.resolveSphereImpactResponse> = Air.resolveSphereImpactResponse(impact, zero,
          sphere.radius, { restitution, friction: pair.value, gyration: inertia.value }, angular);
        if (!response) return motionFailure("motion.flight", "range", prop, "a resolved sphere impulse",
          "The material pair or incident relative velocity is inadmissible.");
        velocity = response.after.velocity;
        angular = response.spin;
      }
      // A return with restitution below one shrinks by the same share each time,
      // so its returns add up to a finite time. The film cannot show a hop lower
      // than its refinement, and the ground takes the body over there.
      const leaving: number = V.dot(velocity, normal);
      const pull: number = Gravity.STANDARD * normal.y;
      if (leaving * leaving / (2 * pull) < Film.FILM_REFINEMENT) {
        velocity = along(velocity, normal);
        outcome = normal.x === 0 && normal.z === 0 && !moves(velocity) && !moves(along(angular, normal)) ? "stick" : "roll";
      } else {
        outcome = "bounce";
        // Each return takes at most 2v/g, and an elastic one never shrinks.
        // Count only returns before the terminal instant, using the ECMAScript
        // array length limit.
        if (restitution === 1 &&
            Math.ceil((end - start) * pull / (2 * leaving)) - 1 + interactions.length >= 0x1_0000_0000)
          return motionFailure("motion.flight", "range", prop, "a representable interaction list",
            "The vertical returns exceed the maximum array length.");
      }
    } else velocity = along(incoming, normal);
    if (outcome !== "bounce") {
      const held: Ratio = support(shape, point, normal);
      if (!held.success) return held;
      // A body that already lies still on its support strikes nothing.
      if (approach === 0 && held.value === 0) break;
    }
    interactions.push({
      ...release, id: JSON.stringify(["contact", prop, impact.id, time]), kind: "contact",
      source: "collisionSolver", filmSecond: time, target: shape?.entryId ?? null, velocity: incoming,
      point, normal, exit: velocity, outcome,
    });
    if (outcome !== "bounce") break;
  }

  // The nose of a prop keeps its place about the velocity. The shortest arc from
  // the launch direction adds no roll on a planar course.
  const nose: ((to: Vector) => Rotation) | undefined = attitude?.kind === "velocity"
    ? Turning.prepareShortestArcFrom(V.normalize(launch.velocity)) : undefined;
  return { success: true, value: {
    interactions, dragSpeedBound,
    read({ filmSecond, side }) {
      let low: number = 0;
      let high: number = arcs.length;
      while (low + 1 < high) {
        const mid: number = Math.floor((low + high) / 2);
        const at: number = arcs[mid]!.interval.start;
        if (filmSecond > at || (filmSecond === at && side !== "left")) low = mid;
        else high = mid;
      }
      const state: State = arcs[low]!.at(filmSecond);
      // Drake a09e1934 multibody/benchmarks/free_body/free_body.cc:73-85,
      // test/multibody_plant_free_body_test.cc:92-117. Compose local spin
      // on the right. A spherical launch keeps its registered rotation in the
      // air, and a roll turns it from there.
      const turn: Rotation = state.rotation ?? (spin && attitude?.kind === "spin"
        ? Q.multiply(rotation, spin(attitude.rate * (filmSecond - release.filmSecond)))
        : nose ? Q.multiply(nose(V.normalize(state.velocity)), rotation) : { ...rotation });
      const position: Vector = filmSecond === release.filmSecond ? { ...launch.point }
        : centre ? V.subtract(state.position, Q.rotateVector(turn, centre)) : state.position;
      return { position, velocity: state.velocity, rotation: turn };
    },
  } };
}
