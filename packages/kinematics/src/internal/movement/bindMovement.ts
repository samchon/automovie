import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerRequest,
  IAutoMovieEntity,
  IAutoMovieMotionError,
  IAutoMovieMotionMoved,
  IAutoMovieMotionOccurrence,
  IAutoMovieResult,
} from "@automovie/interface";

import { planTrajectory } from "../motion-path/timing/planTrajectory";
import type { IEntityClock } from "./IEntityClock";
import type { IStrideClock } from "./IStrideClock";
import { bindEntity } from "./bindEntity";
import { movementEntity } from "./movementEntity";
import { movementFinding } from "./movementFinding";
import { prepareEntityClock } from "./prepareEntityClock";
import { prepareMovementClock } from "./prepareMovementClock";

export function bindMovement(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  source: IEntityClock["source"],
  options: { stride?: IStrideClock; dimensions?: IEntityClock.IInputs["dimensions"]; ackermann?: boolean;
    readPerformance?: IEntityClock.IInputs["readPerformance"];
    reportFlight?: Parameters<typeof prepareEntityClock>[3] } = {},
): IAutoMovieResult<IAutoMovieMotionMoved.IBody, IAutoMovieCompilerLocated<IAutoMovieMotionError>, null> {
  type Finding = IAutoMovieCompilerLocated<IAutoMovieMotionError>;
  const errors: Finding[] = [];
  let entity: IAutoMovieEntity | null = null;
  let inputs: IEntityClock.IInputs = {
    dimensions: options.dimensions,
    readPerformance: options.readPerformance,
  };
  if (source.type === "entity" || source.type === "vehicle") {
    const flight = source.type === "entity" && source.course?.type === "flight"
      ? source.course
      : undefined;
    for (const [i, drive] of (source.travels ?? []).entries()) {
      if (drive.type !== "rate") continue;
      for (const [j, { at }] of drive.keys.entries()) {
        if (at === "start" || !("leg" in at)) continue;
        const axis = "travels." + i + ".keys." + j + ".at.leg";
        if (
          !flight ||
          !Number.isSafeInteger(at.leg) ||
          at.leg < 0 ||
          at.leg >= flight.legs.length
        )
          errors.push(movementFinding(occurrence, axis, at.leg, "The rate key needs an existing flight leg."));
      }
    }
  }
  const tempo = source.type === "footfalls"
    ? source.body.tempo
    : source.type === "legged"
      ? source.tempo
      : undefined;
  if (tempo !== undefined && !(Math.abs(tempo) <= 1))
    errors.push(movementFinding(occurrence, "body.tempo", tempo, "Tempo must be between -1 and 1."));
  if (source.model) {
    const { id, target, scope } = source.model;
    const ref = { id, target, scope };
    const model = movementEntity(request, ref);
    if (!model.success) {
      for (const error of model.errors)
        errors.push(movementFinding(occurrence, "model", error.value, error.reason, "parameter", error));
    } else entity = model.value;
    if (model.success && source.type === "legged" && !inputs.dimensions) {
      const result = request.model.product(ref, { type: "dimensions" });
      if (result.success) inputs = { ...inputs, dimensions: result.value };
      else for (const error of result.errors)
        errors.push(movementFinding(occurrence, "model", error.value, error.reason, "parameter", error));
    }
    if (model.success && source.type === "vehicle") {
      const result = request.model.product(ref, { type: "runningGear" });
      if (result.success && !result.value)
        errors.push(movementFinding(occurrence, "model", ref.id, "The model declares no running gear."));
      else if (result.success) {
        const gear = result.value!;
        inputs = { gear };
        if (gear.type !== "hull" && source.guide.type === "trajectory" &&
            (source.guide.rowing || source.guide.surface?.type === "surface"))
          errors.push(movementFinding(occurrence, "guide", gear.type, "Rowing or moving water requires a hull."));
        if (options.ackermann && gear.type !== "ackermann")
          errors.push(movementFinding(occurrence, "vehicle", gear.type, "The drive requires Ackermann steering."));
        if (gear.type === "ackermann" || gear.type === "differential") {
          const bones = new Set(entity?.rig.bones.map((row) => row.bone));
          const drives = new Set(
            gear.wheels.flatMap((row) => [row.spin, row.steer, row.strut]),
          );
          if (gear.type === "ackermann") {
            drives.add(gear.column);
            drives.add(gear.brake?.link);
            drives.add(gear.accelerator?.link);
          }
          for (const link of drives) if (link !== undefined && !bones.has(link))
            errors.push(movementFinding(occurrence, "vehicle.wheels", link, "Missing driving link " + link + "."));
          for (const row of source.travels ??
            []) if (
            "link" in row &&
            drives.has(row.link)
          )
            errors.push(movementFinding(occurrence, "travels", row.link,
              "Another track drives the vehicle link " + row.link + ".", "channel"));
        }
      } else for (const error of result.errors)
        errors.push(movementFinding(occurrence, "model", error.value, error.reason, "parameter", error));
    }
  }
  // Direct movement bindings retain the prepared reader with the body.
  // Performance clocks and running gear use serializable route coefficients.
  const course = source.type === "entity"
    ? source.course
    : source.type === "vehicle" && inputs.gear?.type === "two-wheel"
      ? source.guide
      : undefined;
  if (course?.type === "trajectory") {
    const result = planTrajectory(course.trajectory);
    if (result.success) inputs = { ...inputs, trajectory: result.value };
    else for (const issue of result.errors) {
      const field: string = issue.path.replace(/^\$input\.(trajectory\.)?/, "").replace(
        /\[(\d+)\]/g,
        ".$1",
      );
      const finding = movementFinding(
        occurrence,
        (source.type === "vehicle" ? "guide." : "course.") + "trajectory." + field,
        issue.value,
        issue.reason,
      );
      errors.push({
        ...finding,
        expected: issue.expected,
        fix: issue.fix,
        feasible: issue.feasible,
      });
    }
  }
  if (errors.length) return { success: false, value: null, errors };
  const clock = source.type === "entity"
    ? prepareEntityClock(
        source,
        inputs.trajectory,
        (index, start, available) => {
          const path: string = "movement.travels[" + index + "]";
          const reason: string = "A joint track starts before the preceding movement ends.";
          const finding = movementFinding(
            occurrence,
            "travels." + index,
            start,
            reason,
            "channel",
          );
          const segments = [...occurrence.path, "travels", index];
          errors.push({
            ...finding,
            path,
            segments,
            source: {
              domain: "constraint",
              kind: "temporal",
              severity: "error",
              path,
              value: start,
              reason,
              segments,
              sources: finding.sources,
              iterations: finding.iterations,
              expected: "non-overlapping joint tracks",
              fix: "Begin this track at or after " + available + " seconds.",
            },
          });
        },
        options.reportFlight,
      )
    : prepareMovementClock(
        source,
        inputs.dimensions?.withersHeight,
        options.stride,
        inputs.trajectory,
      );
  if (errors.length) return { success: false, value: null, errors };
  if (source.type === "legged" && "type" in source.trajectory) {
    if (!clock) return { success: false, value: null, errors: [movementFinding(occurrence, "trajectory",
      source.trajectory.type, "The follower needs a steady straight leader course, finite spacings and an admitted gait.", "service")] };
    const leader = source.trajectory.leader;
    if (
      leader.type === "legged" ||
      leader.type === "entity" ||
      leader.type === "vehicle"
    ) {
      const placed = bindMovement(
        request,
        { ...occurrence, path: [...occurrence.path, "trajectory", "leader"] },
        leader,
        { readPerformance: options.readPerformance },
      );
      if (!placed.success) return placed;
    }
  }
  if (!clock) return { success: false, value: null, errors: [movementFinding(occurrence,
    "movement", source.type, "No supported clock for the requested course, gait or joint schedule.", "service")] };
  let refusal: IAutoMovieCompilerFinding | undefined;
  try {
    const body = bindEntity(clock, entity, undefined, inputs, (finding) => {
      refusal = finding;
    });
    if (body) return { success: true, value: body };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return {
      success: false,
      value: null,
      errors: [
        movementFinding(occurrence, "model", source.model?.id, error.message),
      ],
    };
  }
  if (refusal) {
    return {
      success: false,
      value: null,
      errors: [
        movementFinding(occurrence, "model", refusal.value, refusal.reason),
      ],
    };
  }
  return {
    success: false,
    value: null,
    errors: [
      movementFinding(
        occurrence,
        "movement",
        source.type,
        "The rig, support or drives cannot realize this course.",
        "service",
      ),
    ],
  };
}
