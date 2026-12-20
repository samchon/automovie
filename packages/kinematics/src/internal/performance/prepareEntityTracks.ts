import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieEntity,
  IAutoMovieMotionMoved as Moved,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { bindEntity } from "../movement/bindEntity";
import type { IPerformanceTiming } from "./IPerformanceTiming";

export function prepareEntityTracks(
  request: IAutoMovieCompilerRequest,
  subject: Reader.ISubject,
  timing: IPerformanceTiming,
): IAutoMovieResult<readonly { body: Moved.IBody; stop: number }[], IAutoMovieCompilerFinding, null> {
  const rows = (timing.entities ?? []).filter((row) => row.performer === subject.id)
    .sort((a, b) => a.clock.start - b.clock.start);
  const movements: { body: Moved.IBody; stop: number }[] = [];
  let entry = subject.root;
  for (const { clock, stop, action } of rows) {
    if ((movements.length && movements[movements.length - 1]!.stop > clock.start) ||
        timing.tracks.some((row) => row.performer === subject.id && row.stop > clock.start && row.start < stop))
      return motionFailure("motion.movement", "conflict", action,
        "one root controller", "An entity and another action write the same root.");
    const ref = clock.source.model;
    let entity: IAutoMovieEntity | null = null;
    if (ref && clock.channels.length) {
      const model = request.model.product({ target: ref.target, id: ref.id, scope: ref.scope }, { type: "entity" });
      if (!model.success) return model;
      entity = model.value;
    }
    const body = bindEntity(clock, entity, entry);
    if (!body) return motionFailure("motion.movement", "parameter", action,
      "an admitted rig and course", "The requested drives or root course cannot be placed.");
    movements.push({ body, stop });
    entry = body.root!(stop);
  }
  return { success: true, value: movements };
}
