import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionLeggedTimingBinding as Timing,
  IAutoMovieMotionLeggedFootfallsOutput,
  IAutoMovieMotionOutput,
} from "@automovie/interface";

import type { IProgramServices } from "../program/IProgramServices";
import type { IStrideClock } from "./IStrideClock";
import { bindMovement } from "./bindMovement";
import { movementFinding } from "./movementFinding";
import { prepareStrideClock } from "./prepareStrideClock";
import { publishFootfalls } from "./publishFootfalls";
import { solveMovement } from "./solveMovement";

export function prepareMovementLaws(request: IAutoMovieCompilerRequest): IProgramServices["evaluate"] {
  // A timing slot is private to one invocation. Keep its source with its
  // evaluated output, even across repeated calls with identical command ids.
  interface ITiming {
    readonly source: Context.IData<Timing.IValue>;
    readonly clock: IStrideClock;
  }
  const timings = new Map<IAutoMovieMotionOutput, ITiming>();
  return (command, occurrence, input, slot) => {
    if (command.type !== "solve") return null;
    const { law } = command;
    switch (law.type) {
      case "movement": {
        const binding = input(law.movement);
        return binding?.type === "movement" && "name" in binding
          ? solveMovement(request, occurrence, binding.value) : null;
      }
      case "leggedTiming": {
        const binding = input(law.timing);
        if (binding?.type !== "leggedTiming") return null;
        const source = binding.value;
        const tempo: number | undefined = source.type === "model" ? source.tempo : source.body.tempo;
        const type = "leggedFootfalls";
        if (tempo !== undefined && !(Math.abs(tempo) <= 1))
          return { type, occurrence, value: { success: false, value: null, errors: [
            movementFinding(occurrence, "body.tempo", tempo, "Tempo must be between -1 and 1."),
          ] } };
        let withers: number | undefined;
        if (source.type === "measured") {
          if (!(source.body.hip > 0 && source.body.withers > 0))
            return { type, occurrence, value: { success: false, value: null, errors: [
              movementFinding(occurrence, "body", source.body, "Positive hip and withers heights are required."),
            ] } };
          withers = source.body.withers;
        } else {
          const { id, target, scope } = source.model;
          const dims = request.model.product({ id, target, scope }, { type: "dimensions" });
          if (!dims.success) return { type, occurrence, value: { success: false, value: null,
            errors: dims.errors.map((error) => movementFinding(occurrence, "model", error.value, error.reason, "parameter", error)) } };
          withers = dims.value.withersHeight;
        }
        const clock = prepareStrideClock(source, tempo, withers);
        if (!clock) return { type, occurrence, value: { success: false, value: null, errors: [
          movementFinding(occurrence, "timing", law.timing, "No measured clock supports this course and gait.", "service"),
        ] } };
        const output: IAutoMovieMotionLeggedFootfallsOutput = { type, occurrence,
          value: { success: true, value: publishFootfalls(clock) } };
        timings.set(output, { source, clock });
        return output;
      }
      case "leggedFootfalls":
      case "leggedMove": {
        const timing = slot(law.timing);
        if (timing?.type !== "leggedFootfalls") return null;
        if (law.type === "leggedFootfalls") return { ...timing, occurrence };
        const type = law.type;
        if (!timing.value.success) return { type, occurrence, value: timing.value };
        const data = timings.get(timing);
        const support = input(law.support);
        if (!data || support?.type !== "leggedSupport") return null;
        const { source, clock } = data;
        const { model, ground, posture } = support;
        if (source.type === "model") {
          const a = source.model;
          if (a.id !== model.id || a.target !== model.target || a.scope?.length !== model.scope?.length ||
              a.scope?.some((s, i) => s.id !== model.scope?.[i]?.id || s.type !== model.scope?.[i]?.type))
            return { type, occurrence, value: { success: false, value: null, errors: [
              movementFinding(occurrence, "support.model", model.id, "Support and timing name different models."),
            ] } };
        }
        const result = bindMovement(request, occurrence, {
          type: "legged", model, ground, table: source.table, trajectory: source.trajectory, ...posture,
        }, clock);
        if (!result.success) return { type, occurrence, value: result };
        const body = result.value;
        if (!body.entity) return null;
        return { type, occurrence, value: { success: true, value: {
          footfalls: timing.value.value, plan: { ...body, entity: body.entity },
        } } };
      }
      case "ackermannDrive": {
        const vehicle = input(law.vehicle);
        const course = input(law.course);
        if (vehicle?.type !== "ackermannVehicle" || course?.type !== "vehicleCourse") return null;
        const result = bindMovement(request, occurrence, {
          type: "vehicle", model: vehicle.model,
          guide: { type: "trajectory", trajectory: course.trajectory, surface: course.surface, slips: course.slips },
        }, undefined, true);
        if (!result.success) return { type: law.type, occurrence, value: { success: false, value: null,
          errors: result.errors.map((error) => ({
            domain: "constraint" as const, kind: "physics" as const, severity: "error" as const,
            path: error.path, segments: error.segments, iterations: error.iterations, sources: error.sources,
            axis: error.axis, value: error.value, expected: error.expected, reason: error.reason, fix: error.fix, feasible: null,
          })) } };
        const body = result.value;
        return body.entity ? { type: law.type, occurrence,
          value: { success: true, value: { ...body, entity: body.entity } } } : null;
      }
      default: return null;
    }
  };
}
