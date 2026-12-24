import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFlightReader as Flight,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieProjectileState as State,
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

export function prepareTrajectory(
  launch: Launch,
  body: IFlightBody,
  release: Reader.IInteraction,
  end: number,
  floor?: IFloor,
  carried?: Pick<ICarriedMotion, "centre" | "angular">,
): IAutoMovieResult<ITrajectory, IAutoMovieCompilerFinding, null> {
  const { sphere, attitude, rotation, prop } = launch;
  if (body.body?.drag && launch.aim)
    return motionFailure("motion.flight", "service", prop, "a drag-free aim or a measured launch velocity",
      "The inverse launch law assumes constant acceleration.");
  if (!rotation) return motionFailure("motion.flight", "reference", prop, "a displayed release rotation",
    "The world frame is missing at release.");
  if (floor && !sphere) return motionFailure("motion.flight", "service", prop,
    "one measured spherical collision shape", "The swept prop requires a supported collider in this environment.");
  // The arc carries the sphere's centre, or the point a released body turns about.
  const centre: Vector | undefined = sphere?.centre ?? carried?.centre;
  const offset: Vector | undefined = centre && Q.rotateVector(rotation, centre);
  const spin: ((angle: number) => Rotation) | undefined = attitude?.kind === "spin"
    ? Q.prepareAxisAngle(attitude.axis)
    : undefined;
  const interactions: Reader.IInteraction[] = [release];
  const arcs: Flight[] = [];
  let dragSpeedBound: number | undefined;
  const gravity: Vector = Gravity.down();
  const zero: Vector = { x: 0, y: 0, z: 0 };
  let start: number = release.filmSecond;
  let origin: Vector = offset ? V.add(launch.point, offset) : launch.point;
  let velocity: Vector = launch.velocity;
  let angular: Vector = carried?.angular ?? zero;
  let gyration: number | undefined;
  const friction: Map<string, number> = new Map();
  for (;;) {
    const path: Parameters<typeof prepareArc>[0] = {
      origin,
      velocity,
      gravity,
      scope: { start, end },
    };
    const dragged = body.body?.drag && end !== start
      ? prepareDragArc(path, body.body.drag, body.body.mass)
      : undefined;
    const arc = dragged === undefined ? prepareArc(path) : dragged;
    if (dragged && !arcs.length) dragSpeedBound = dragged.path.fastest;
    if (!arc) return motionFailure("motion.flight", "range", prop, "a finite trajectory",
      "The arc exceeds the available range on the film clock.");
    arcs.push(arc);
    if (!sphere || (!floor && !launch.rebound)) break;
    const result = floor &&
      firstLanding(floor, { ...path, radius: sphere.radius }, arc);
    if (result && !result.success) return result;
    const shape = result?.value?.shape;
    // A grounded performer may supply a measured support plane even in a
    // performance without an environment. Never bypass placed geometry.
    const plane = !floor && launch.rebound;
    const impact = plane
      ? Air.resolvePlaneImpact(
          { ...path, radius: sphere.radius },
          arc,
          {
            id: "ground",
            point: { ...zero, y: plane.floor },
            normal: { ...zero, y: 1 },
            velocity: zero,
          },
          origin.y - (plane.floor + sphere.radius),
        )
      : result?.value?.impact;
    if (typeof impact === "string") return motionFailure("motion.flight", "range", prop,
      "an isolated ground contact", impact);
    if (!impact) break;
    const { time, before, normal, point } = impact;
    const incoming: Vector = before.velocity;
    if (
      incoming.y > 0 ||
      (incoming.y === 0 &&
      (time !== start ||
      velocity.y !== 0))
    )
      return motionFailure("motion.flight", "range", prop, "a descending arrival",
        "The film clock cannot separate approach from departure.");
    const stopped: boolean = incoming.y === 0;
    if (stopped && (incoming.x !== 0 || incoming.z !== 0))
      return motionFailure("motion.flight", "service", prop, "a resolved rolling or sliding contact",
        "Horizontal contact begins without an approaching normal speed.");
    if (stopped) {
      const position: Vector = before.position;
      arcs.push({
        interval: { start: time, end },
        at: () => ({ position: { ...position }, velocity: { ...zero } }),
      });
      break;
    }
    const restitution: number | undefined = body.body?.restitution;
    if (restitution === undefined || restitution < 0 || restitution > 1)
      return motionFailure("motion.flight", "reference", prop, "measured normal restitution",
        "The body has no admitted contact response.");
    const contact: NonNullable<IFlightBody["body"]>["contact"] = body.body?.contact;
    if (contact?.fracture !== undefined || contact?.passLoss !== undefined ||
        contact?.embed !== undefined || contact?.glance !== undefined)
      return motionFailure("motion.flight", "service", prop, "a non-destructive sphere contact",
        "The declared impact outcome needs a separate material law.");
    // Drake a09e1934 examples/bouncing_ball/bouncing_ball.h:106-130,
    // test/bouncing_ball_test.cc:17-73,159-220. A purely normal impact
    // requires neither a tangent material pair nor an inertia estimate.
    origin = before.position;
    start = time;
    if (
      incoming.x === 0 &&
      incoming.z === 0 &&
      angular.x === 0 &&
      angular.z === 0
    )
      velocity = { x: 0, y: -restitution * incoming.y, z: 0 };
    else {
      if (!shape) return motionFailure("motion.flight", "reference", prop, "a registered material pair",
        "Tangential motion needs a measured ground finish.");
      if (gyration === undefined) {
        if (!body.inertia) return motionFailure("motion.flight", "reference", prop,
          "the sphere's measured inertia ratio", "A tangential contact changes both speed and spin.");
        const ratio: ReturnType<typeof body.inertia> = body.inertia();
        if (!ratio.success) return ratio;
        gyration = ratio.value;
      }
      // A model's prebound pair can refer to another support. Resolve the
      // actual contacted finish once, and only when there is tangential motion.
      let coefficient: number | undefined = sphere.tangentialFriction ??
        friction.get(shape.id);
      if (coefficient === undefined) {
        if (!body.friction) return motionFailure("motion.flight", "reference", shape.id,
          "kinetic friction for this material pair", "The incident sphere has a tangential rate.");
        const pair: ReturnType<typeof body.friction> = body.friction(shape);
        if (!pair.success) return pair;
        coefficient = pair.value;
        friction.set(shape.id, coefficient);
      }
      const response: ReturnType<typeof Air.resolveSphereImpactResponse> = Air.resolveSphereImpactResponse(
        impact,
        zero,
        sphere.radius,
        {
          restitution,
          friction: coefficient,
          gyration,
        },
        angular,
      );
      if (!response) return motionFailure("motion.flight", "range", prop, "a resolved sphere impulse",
        "The material pair or incident relative velocity is inadmissible.");
      velocity = response.after.velocity;
      angular = response.spin;
    }
    if (
      velocity.y === 0 &&
      (velocity.x !== 0 ||
      velocity.z !== 0 ||
      angular.x !== 0 ||
      angular.z !== 0)
    )
      return motionFailure("motion.flight", "service", prop, "a rolling or sliding law after contact",
        "The sphere retains tangential motion while supported.");
    if (restitution > 0 && !(velocity.y > 0))
      return motionFailure("motion.flight", "range", prop, "a resolvable outgoing normal speed",
        "The reflected velocity is too small to separate from the surface.");
    interactions.push({
      ...release,
      id: JSON.stringify(["contact", prop, impact.id, time]),
      kind: "contact",
      source: "collisionSolver",
      filmSecond: time,
      target: shape?.entryId ?? null,
      velocity: incoming,
      point,
      normal,
      exit: velocity,
      outcome: velocity.y === 0 ? "stick" : "bounce",
    });
    if (velocity.y === 0) {
      const position: Vector = origin;
      arcs.push({
        interval: { start, end },
        at: () => ({ position: { ...position }, velocity: { ...zero } }),
      });
      break;
    }
    // Each vertical return takes at most 2v/g. With drag the exact period
    // is (atan(u) + asinh(u)) * terminal/g for u = v/terminal. The next
    // upward speed is at most restitution times this one.
    if (velocity.x === 0 && velocity.z === 0) {
      const period: number = 2 * (velocity.y / Gravity.STANDARD);
      const remaining: number = end - start;
      if (restitution < 1 && period <= remaining * (1 - restitution))
        return motionFailure("motion.flight", "service", prop, "a finite sequence of isolated impacts",
          "The normal returns accumulate within playback without a settling law.");
      // All subsequent periods are at most this one. Count only returns
      // before the terminal instant, using the ECMAScript array length limit.
      if (
        Math.ceil(remaining / period) - 1 + interactions.length >=
        0x1_0000_0000
      )
        return motionFailure("motion.flight", "range", prop, "a representable interaction list",
          "The vertical returns exceed the maximum array length.");
    }
  }
  return { success: true, value: {
    interactions, dragSpeedBound,
    read({ filmSecond, side }) {
      let low: number = 0;
      let high: number = arcs.length;
      while (low + 1 < high) {
        const mid: number = Math.floor((low + high) / 2);
        const at: number = arcs[mid]!.interval.start;
        if (filmSecond > at || (filmSecond === at && side !== "left"))
          low = mid;
        else high = mid;
      }
      const state: State = arcs[low]!.at(filmSecond);
      // Drake a09e1934 multibody/benchmarks/free_body/free_body.cc:73-85,
      // test/multibody_plant_free_body_test.cc:92-117. Compose local spin
      // on the right. A spherical launch keeps its registered rotation.
      const turn: Rotation = spin && attitude?.kind === "spin"
        ? Q.multiply(rotation, spin(attitude.rate * (filmSecond - release.filmSecond))) : { ...rotation };
      const position: Vector = filmSecond === release.filmSecond ? { ...launch.point }
        : centre ? V.subtract(state.position, Q.rotateVector(turn, centre)) : state.position;
      return { position, velocity: state.velocity, rotation: turn };
    },
  } };
}
