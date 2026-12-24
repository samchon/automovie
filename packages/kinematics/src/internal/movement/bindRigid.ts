import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRequest,
  IAutoMovieEntity,
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionOccurrence,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
  IAutoMovieMotionMovementOutput as Output,
} from "@automovie/interface";
import {
  AutoMoviePhysicsProp as Prop,
  AutoMoviePhysicsWind as Wind,
  type IAutoMoviePhysicsMotionPlan,
} from "@automovie/physics";

import { aimVelocity } from "../projectile-flight/aimVelocity";
import { bindCloth } from "./bindCloth";
import { bindDeck } from "./bindDeck";
import { bindFracture } from "./bindFracture";
import { departureVelocity } from "./departureVelocity";
import { movementEntity } from "./movementEntity";
import { movementFinding } from "./movementFinding";
import { prepareBound } from "./prepareBound";
import { prepareBoxFlight } from "./prepareBoxFlight";
import { prepareShaft } from "./prepareShaft";
import { prepareUpright } from "./prepareUpright";
import { rigidReader } from "./rigidReader";
import { solveMovement } from "./solveMovement";
import { watchGoals } from "./watchGoals";

/** Bind a loose prop to its film clock and the rig of its displayed model. */
export function bindRigid(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  movement: Context.IData<IAutoMovieMotionMovementRigid>,
  readPerformance?: (
    demand?: IAutoMoviePerformanceReader.IRequest,
  ) => IAutoMoviePerformanceReader | undefined,
): Output {
  function refuse(axis: string, value: unknown, reason: string): Output {
    return {
      type: "movement",
      occurrence,
      value: {
        success: false,
        value: null,
        errors: [movementFinding(occurrence, axis, value, reason)],
      },
    };
  }
  if (movement.cloth) return bindCloth(request, occurrence, movement);
  const { bodies, planes, end } = movement;
  if (bodies.length && bodies.every((body) => body.shape.type === "profile"))
    return bindDeck(request, occurrence, movement);
  if (bodies.length !== (movement.breaks ? 0 : 1))
    return refuse("bodies", bodies.length, "Coupled bodies need measured physical profiles.");
  const plane = planes?.[0];
  if (movement.breaks)
    return bindFracture(request, occurrence, movement, movement.breaks, readPerformance);
  const release = bodies[0]!;
  const { shape, model, from, start, spin, carrier, fixed } = release;
  if ("source" in from) {
    const source = solveMovement(
      request,
      occurrence,
      from.source,
      readPerformance,
    );
    if (!source.value.success) return source;
    const leader = source.value.value.bodies.at(-1);
    const time = typeof from.at === "number"
      ? from.at
      : leader?.instants.find(({ name }) => name === from.at)?.time;
    const frame = time !== undefined && leader?.frame("site", from.site, time);
    if (!leader || !frame || time === undefined)
      return refuse("bodies.0.from", from.site, "Supply a posed launch site and an existing cue.");
    const outgoing = release.velocity ??
      departureVelocity(from, leader, frame, time);
    if (!outgoing)
      return refuse("bodies.0.velocity", from.site, "The departure needs a resolved release speed.");
    const result = bindRigid(
      request,
      occurrence,
      {
        ...movement,
        bodies: [{ ...release, from: frame, start: time, velocity: outgoing }],
      },
      readPerformance,
    );
    if (result.value.success) return { type: "movement", occurrence, value: { success: true,
      value: { bodies: [...source.value.value.bodies, ...result.value.value.bodies] } } };
    return result;
  }
  const initial = release.velocity ?? { x: 0, y: 0, z: 0 };
  const aimed = "type" in initial
    ? aimVelocity(from.position, initial)
    : initial;
  if (!aimed)
    return refuse("bodies.0.velocity", initial, "The specified speed cannot reach the target.");
  const velocity: IAutoMovieVector3 = carrier ? V.add(aimed, carrier) : aimed;
  if (fixed || (movement.targets?.length && shape.type !== "shaft") ||
      (spin &&
        shape.type !== "round") || (movement.wind &&
        shape.type !== "plate"))
    return refuse("bodies.0", shape.type, "This law needs a direct release in the world frame.");
  if (
    start === undefined ||
    !Number.isFinite(start) ||
    (end !== undefined &&
    !(end > start &&
    Number.isFinite(end - start)))
  )
    return refuse("bodies.0.start", start, "Give the release a finite second before its end.");
  let entity: IAutoMovieEntity | undefined;
  if (model) {
    const { id, target, scope } = model;
    const result = movementEntity(request, { id, target, scope });
    if (!result.success) return { type: "movement", occurrence, value: { success: false, value: null,
      errors: result.errors.map((error) => movementFinding(occurrence, "bodies.0.model", error.value, error.reason, "parameter", error)) } };
    entity = result.value ?? undefined;
  }
  function publish(plan: IAutoMoviePhysicsMotionPlan): Output {
    const stop: number = Math.min(end ?? Infinity, plan.end);
    const body = rigidReader(
      entity,
      plan.start,
      stop,
      plan.instants.filter(({ time }) => time <= stop).map(
        ({ label, time }) => ({ name: label, time }),
      ),
      (time) => plan.at(Math.min(stop, time)).transform,
      (time) => time > stop && stop < plan.end ? null : plan.at(time),
    );
    if (!body)
      return refuse("bodies.0.model", model, "The model cannot hold its resting joint configuration.");
    if (movement.watch?.length && (shape.type !== "round" || spin || !model ||
        !watchGoals(body, model.id, shape.radius, movement.watch, readPerformance?.({ performers: [] }))))
      return refuse("watch", movement.watch, "Goal watches need a named round body and a fixed mouth.");
    return {
      type: "movement",
      occurrence,
      value: { success: true, value: { bodies: [body] } },
    };
  }
  if (shape.type === "shaft" && end !== undefined && !planes?.length) {
    const plan = prepareShaft(
      from,
      velocity,
      start,
      end,
      shape,
      movement.targets ?? [],
    );
    return plan
      ? publish(plan)
      : refuse("targets", movement.targets, "Invalid shaft flight or target.");
  }
  if (planes?.length && end !== undefined && (shape.type === "round" ||
    shape.type === "upright") &&
      (planes.length > 1 || (spin && plane && (velocity.y !== 0 ||
        from.position.y !== plane.point.y + (shape.type === "round" ? shape.radius : 0))))) {
    const plan = prepareBoxFlight(
      from,
      velocity,
      start,
      end,
      shape,
      planes,
      spin,
    );
    return plan
      ? publish(plan)
      : refuse(
          "planes",
          planes,
          "Separate the smooth level bed and perpendicular wall contacts.",
        );
  }
  if (!plane || planes?.length !== 1 ||
      !(plane.normal.y > 0 &&
        (plane.friction ??
        0) >= 0 &&
        (plane.resistance ??
        0) >= 0))
    return refuse("planes", planes, "Provide one upward support with nonnegative friction and resistance.");
  const surface: Prop.ISurface = {
    ...plane,
    friction: plane.friction ?? 0,
    resistance: plane.resistance ?? 0,
  };
  if (end !== undefined && (shape.type === "upright" ||
    shape.type === "round") &&
      !plane.normal.x && !plane.normal.z && (velocity.y !== 0 ||
        from.position.y !== plane.point.y + (shape.type === "round" ? shape.radius : 0)) &&
      (shape.type === "round" || plane.restitution)) {
    const plan = !spin &&
      prepareBound(from, velocity, start, end, shape, plane);
    return plan
      ? publish(plan)
      : refuse(
          "bodies.0",
          shape.type,
          "The launch needs a resolvable sequence of contacts.",
        );
  }
  if (shape.type === "upright" && end !== undefined) {
    const plan = prepareUpright(from, velocity, plane, start, end);
    return plan
      ? publish(plan)
      : refuse("bodies.0", from, "Start on the support or above a level floor.");
  }
  let wind: ((point: IAutoMovieVector3, time: number) => IAutoMovieVector3) | undefined;
  if (movement.wind) {
    const field = Wind.prepare(movement.wind);
    if (!field.success)
      return refuse("wind", movement.wind, field.errors[0]!.reason);
    wind = field.value.at;
  }
  const result = shape.type === "round" && end !== undefined
    ? Prop.roll({ ...shape, from, velocity, spin, start, end, surface })
    : shape.type === "disc"
      ? Prop.spinDown({ ...shape, start, point: from.position, surface })
      : shape.type === "plate" && plane.normal.x === 0 && plane.normal.z === 0
        ? Prop.flutter({
            ...shape,
            from,
            velocity,
            spin: shape.turning,
            start,
            ground: plane.point.y,
            wind,
          })
        : null;
  if (!result)
    return refuse("bodies.0.shape", shape.type, "Unsupported shape, support or time window.");
  if (!result.success) return { type: "movement", occurrence, value: { success: false, value: null,
    errors: result.errors.map((error) => movementFinding(occurrence, "bodies.0", error.value, error.reason)) } };
  return publish(result.value);
}
