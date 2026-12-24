import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieEntity,
  IAutoMovieResult,
  IAutoMovieMotionMoved as Moved,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { bindEntity } from "../movement/bindEntity";
import { movementEntity } from "../movement/movementEntity";
import { solveMovement } from "../movement/solveMovement";
import { withoutValue } from "../query-answer/withoutValue";
import type { IPerformanceTiming } from "./IPerformanceTiming";

export function prepareEntityTracks(
  request: IAutoMovieCompilerRequest,
  subject: Reader.ISubject,
  timing: IPerformanceTiming,
): IAutoMovieResult<readonly { body: Moved.IBody; stop: number; action: string }[], IAutoMovieCompilerFinding, null> {
  const rows = (timing.entities ?? []).filter((row) => row.performer === subject.id)
    .sort((a, b) => a.clock.start - b.clock.start);
  const movements: { body: Moved.IBody; stop: number; action: string }[] = [];
  let entry = subject.root;
  for (const { clock, stop, action } of rows) {
    if ((movements.length &&
      movements[movements.length -
      1]!.stop > clock.start) ||
        timing.tracks.some((row) => row.performer === subject.id && row.stop > clock.start && row.start < stop))
      return motionFailure("motion.movement", "conflict", action,
        "one root controller", "An entity and another action write the same root.");
    const ref = clock.source.model;
    if (clock.source.type === "vehicle" && clock.source.guide.type === "leader") {
      const result = solveMovement(
        request,
        { root: action, path: [action], iterations: [] },
        clock.source,
      );
      if (!result.value.success) {
        const error = result.value.errors[0]!;
        return motionFailure(
          "motion.tow",
          "parameter",
          action,
          error.expected,
          error.reason,
        );
      }
      const body = result.value.value.bodies.at(-1)!;
      movements.push({ body, stop, action });
      entry = body.root!(stop);
      continue;
    }
    let entity: IAutoMovieEntity | null = null;
    let inputs: Parameters<typeof bindEntity>[3];
    if (ref && (clock.source.type !== "entity" || clock.channels.length)) {
      const model = movementEntity(request, {
        target: ref.target,
        id: ref.id,
        scope: ref.scope,
      });
      if (!model.success) return model;
      entity = model.value;
      if (clock.source.type === "vehicle") {
        const gear = request.model.product(ref, { type: "runningGear" });
        if (!gear.success) return withoutValue(gear);
        if (!gear.value) return motionFailure("motion.movement", "parameter", action,
          "a model with running gear", "The model declares no running gear.");
        inputs = { gear: gear.value };
      } else if (
        clock.source.type === "legged" ||
        clock.posture?.keys.some((
        key,
      ) => key.heading)
      ) {
        const dimensions = request.model.product(ref, { type: "dimensions" });
        if (!dimensions.success) return withoutValue(dimensions);
        inputs = { dimensions: dimensions.value };
      }
    }
    let body: Moved.IBody | null;
    try {
      body = bindEntity(clock, entity, entry, inputs);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return motionFailure(
        "motion.movement",
        "parameter",
        action,
        "reachable contacts and joint limits",
        error.message,
      );
    }
    if (!body) return motionFailure("motion.movement", "parameter", action,
      "an admitted rig and course", "The requested drives or root course cannot be placed.");
    movements.push({ body, stop, action });
    entry = body.root!(stop);
  }
  return { success: true, value: movements };
}
