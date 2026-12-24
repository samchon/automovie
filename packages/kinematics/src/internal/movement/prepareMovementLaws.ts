import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionLeggedFootfallsOutput,
  IAutoMovieMotionMoved,
  IAutoMovieMotionOutput,
  IAutoMoviePerformanceReader,
  IAutoMovieMotionLeggedTimingBinding as Timing,
} from "@automovie/interface";

import type { IProgramServices } from "../program/IProgramServices";
import type { IEntityClock } from "./IEntityClock";
import type { IStrideClock } from "./IStrideClock";
import { bindMovement } from "./bindMovement";
import { bindTow } from "./bindTow";
import { movementFinding } from "./movementFinding";
import { prepareStrideClock } from "./prepareStrideClock";
import { publishFootfalls } from "./publishFootfalls";
import { solveMovement } from "./solveMovement";

export function prepareMovementLaws(
  request: IAutoMovieCompilerRequest,
  readPerformance?: (
    demand?: IAutoMoviePerformanceReader.IRequest,
  ) => IAutoMoviePerformanceReader | undefined,
): IProgramServices["evaluate"] {
  // A timing slot is private to one invocation. Keep its source with its
  // evaluated output, even across repeated calls with identical command ids.
  interface ITiming {
    readonly source: Context.IData<Timing.IValue>;
    readonly clock: IStrideClock;
    readonly dimensions?: IEntityClock.IInputs["dimensions"];
  }
  const timings = new Map<IAutoMovieMotionOutput, ITiming>();
  const leaders = new Map<IAutoMovieMotionOutput, { body: IAutoMovieMotionMoved.IBody; floor: number }>();
  return (command, occurrence, input, slot) => {
    if (command.type !== "solve") return null;
    const { law } = command;
    switch (law.type) {
      case "movement": {
        const binding = input(law.movement);
        return binding?.type === "movement" && "name" in binding
          ? solveMovement(request, occurrence, binding.value, readPerformance)
          : null;
      }
      case "leggedTiming": {
        const binding = input(law.timing);
        if (binding?.type !== "leggedTiming") return null;
        const source = binding.value;
        const tempo: number | undefined = source.type === "model"
          ? source.tempo
          : source.body.tempo;
        const type = "leggedFootfalls";
        if (tempo !== undefined && !(Math.abs(tempo) <= 1))
          return { type, occurrence, value: { success: false, value: null, errors: [
            movementFinding(occurrence, "body.tempo", tempo, "Tempo must be between -1 and 1."),
          ] } };
        let dimensions: IEntityClock.IInputs["dimensions"];
        if (source.type === "measured") {
          if (!(source.body.hip > 0 && source.body.withers > 0) ||
              !Number.isFinite(source.body.hip) || !Number.isFinite(source.body.withers))
            return { type, occurrence, value: { success: false, value: null, errors: [
              movementFinding(occurrence, "body", source.body, "Positive hip and withers heights are required."),
            ] } };
        } else {
          const { id, target, scope } = source.model;
          const dims = request.model.product(
            { id, target, scope },
            { type: "dimensions" },
          );
          if (!dims.success) return { type, occurrence, value: { success: false, value: null,
            errors: dims.errors.map((error) => movementFinding(occurrence, "model", error.value, error.reason, "parameter", error)) } };
          dimensions = dims.value;
        }
        const clock = prepareStrideClock(
          source,
          tempo,
          source.type === "measured"
            ? source.body.withers
            : dimensions?.withersHeight,
        );
        if (!clock) return { type, occurrence, value: { success: false, value: null, errors: [
          movementFinding(occurrence, "timing", law.timing, "No measured clock supports this course and gait.", "service"),
        ] } };
        const output: IAutoMovieMotionLeggedFootfallsOutput = {
          type,
          occurrence,
          value: { success: true, value: publishFootfalls(clock) },
        };
        timings.set(output, { source, clock, dimensions });
        return output;
      }
      case "leggedFootfalls":
      case "leggedMove": {
        const timing = slot(law.timing);
        if (timing?.type !== "leggedFootfalls") return null;
        if (law.type === "leggedFootfalls") return { ...timing, occurrence };
        const type = law.type;
        if (!timing.value.success)
          return { type, occurrence, value: timing.value };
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
        const result = bindMovement(
          request,
          occurrence,
          {
            type: "legged",
            model,
            ground,
            table: source.table,
            trajectory: source.trajectory,
            ...posture,
          },
          { stride: clock, dimensions: data.dimensions },
        );
        if (!result.success) return { type, occurrence, value: result };
        const body = result.value;
        if (!body.entity) return null;
        const output: IAutoMovieMotionOutput = {
          type,
          occurrence,
          value: {
            success: true,
            value: {
              footfalls: timing.value.value,
              plan: { ...body, entity: body.entity },
            },
          },
        };
        if (ground?.type === "plane")
          leaders.set(output, { body, floor: ground.height });
        return output;
      }
      case "ackermannDrive": {
        const vehicle = input(law.vehicle);
        const course = input(law.course);
        if (
          vehicle?.type !== "ackermannVehicle" ||
          course?.type !== "vehicleCourse"
        )
          return null;
        const result = bindMovement(
          request,
          occurrence,
          {
            type: "vehicle",
            model: vehicle.model,
            guide: {
              type: "trajectory",
              trajectory: course.trajectory,
              surface: course.surface,
              slips: course.slips,
            },
          },
          { ackermann: true },
        );
        if (!result.success) return { type: law.type, occurrence, value: { success: false, value: null,
          errors: result.errors.map((error) => ({
            domain: "constraint" as const, kind: "physics" as const, severity: "error" as const,
            path: error.path, segments: error.segments, iterations: error.iterations, sources: error.sources,
            axis: error.axis, value: error.value, expected: error.expected, reason: error.reason, fix: error.fix, feasible: null,
          })) } };
        const body = result.value;
        return body.entity
          ? {
              type: law.type,
              occurrence,
              value: { success: true, value: { ...body, entity: body.entity } },
            }
          : null;
      }
      case "animalDraft": {
        const movement = slot(law.movement);
        const cart = input(law.cart);
        if (movement?.type !== "leggedMove" || cart?.type !== "draftCart")
          return null;
        const type = law.type;
        if (!movement.value.success)
          return { type, occurrence, value: movement.value };
        const leader = leaders.get(movement);
        if (!leader) return null;
        const animal = movement.value.value;
        const result = bindTow(
          request,
          occurrence,
          leader.body,
          leader.floor,
          cart,
        );
        if (!result.success)
          return { type, occurrence, value: { ...result, value: { animal, cart: null } } };
        const body = result.value;
        return body.entity
          ? {
              type,
              occurrence,
              value: {
                success: true,
                value: { animal, cart: { ...body, entity: body.entity } },
              },
            }
          : null;
      }
      case "flightContinuation":
      case "flightImpact":
      case "flightLaunch":
        return null;
    }
  };
}
