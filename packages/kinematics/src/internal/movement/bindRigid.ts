import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRequest,
  IAutoMoviePerformanceReader,
  IAutoMovieEntity,
  IAutoMovieMotionMovementOutput as Output,
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionOccurrence,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMoviePhysicsProp as Prop,
  AutoMoviePhysicsWind as Wind,
  type IAutoMoviePhysicsMotionPlan,
} from "@automovie/physics";

import { bindCloth } from "./bindCloth";
import { bindFracture } from "./bindFracture";
import { movementFinding } from "./movementFinding";
import { prepareUpright } from "./prepareUpright";
import { rigidReader } from "./rigidReader";

/** Bind a loose prop to its film clock and the rig of its displayed model. */
export function bindRigid(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  movement: Context.IData<IAutoMovieMotionMovementRigid>,
  readPerformance?: () => IAutoMoviePerformanceReader | undefined,
): Output {
  function refuse(axis: string, value: unknown, reason: string): Output {
    return { type: "movement", occurrence, value: { success: false, value: null,
      errors: [movementFinding(occurrence, axis, value, reason)] } };
  }
  if (movement.cloth) return bindCloth(request, occurrence, movement);
  const { bodies, planes, end } = movement;
  if (movement.watch?.length || movement.targets?.length || bodies.length !== (movement.breaks ? 0 : 1))
    return refuse("bodies", bodies.length, "Coupled bodies and impact watches require a contact solve.");
  const plane = planes?.[0];
  if (movement.breaks) return bindFracture(request, occurrence, movement, movement.breaks, readPerformance);
  if (!plane || planes?.length !== 1 || (plane.restitution ?? 0) !== 0 ||
      !(plane.normal.y > 0 && (plane.friction ?? 0) >= 0 && (plane.resistance ?? 0) >= 0))
    return refuse("planes", planes, "Provide one upward, non-bouncing support with nonnegative friction and resistance.");
  const { shape, model, from, start, velocity = { x: 0, y: 0, z: 0 }, spin, carrier, fixed } = bodies[0]!;
  if (!("position" in from) || "type" in velocity || fixed || carrier ||
      (spin && shape.type !== "round") || (movement.wind && shape.type !== "plate"))
    return refuse("bodies.0", shape.type, "This law needs a direct release in the world frame.");
  if (start === undefined || !Number.isFinite(start) || (end !== undefined && !(end > start && Number.isFinite(end - start))))
    return refuse("bodies.0.start", start, "Give the release a finite second before its end.");
  let entity: IAutoMovieEntity | undefined;
  if (model) {
    const { id, target, scope } = model;
    const result = request.model.product({ id, target, scope }, { type: "entity" });
    if (!result.success) return { type: "movement", occurrence, value: { success: false, value: null,
      errors: result.errors.map((error) => movementFinding(occurrence, "bodies.0.model", error.value, error.reason, "parameter", error)) } };
    entity = result.value ?? undefined;
  }
  const surface: Prop.ISurface = { ...plane, friction: plane.friction ?? 0, resistance: plane.resistance ?? 0 };
  function publish(plan: IAutoMoviePhysicsMotionPlan): Output {
    const stop: number = Math.min(end ?? Infinity, plan.end);
    const body = rigidReader(entity, plan.start, stop,
      plan.instants.filter(({ time }) => time <= stop).map(({ label, time }) => ({ name: label, time })),
      (time) => plan.at(Math.min(stop, time)).transform,
      (time) => time > stop && stop < plan.end ? null : plan.at(time));
    if (!body) return refuse("bodies.0.model", model, "The model cannot hold its resting joint configuration.");
    return { type: "movement", occurrence, value: { success: true, value: { bodies: [body] } } };
  }
  if (shape.type === "upright" && end !== undefined) {
    const plan = prepareUpright(from, velocity, plane, start, end);
    return plan ? publish(plan) : refuse("bodies.0", from, "Start on the support or above a level floor.");
  }
  let wind: ((point: IAutoMovieVector3, time: number) => IAutoMovieVector3) | undefined;
  if (movement.wind) {
    const field = Wind.prepare(movement.wind);
    if (!field.success) return refuse("wind", movement.wind, field.errors[0]!.reason);
    wind = field.value.at;
  }
  const result = shape.type === "round" && end !== undefined
    ? Prop.roll({ ...shape, from, velocity, spin, start, end, surface })
    : shape.type === "disc"
      ? Prop.spinDown({ ...shape, start, point: from.position, surface })
      : shape.type === "plate" && plane.normal.x === 0 && plane.normal.z === 0
        ? Prop.flutter({ ...shape, from, velocity, spin: shape.turning, start, ground: plane.point.y, wind })
        : null;
  if (!result) return refuse("bodies.0.shape", shape.type, "Unsupported shape, support or time window.");
  if (!result.success) return { type: "movement", occurrence, value: { success: false, value: null,
    errors: result.errors.map((error) => movementFinding(occurrence, "bodies.0", error.value, error.reason)) } };
  return publish(result.value);
}
