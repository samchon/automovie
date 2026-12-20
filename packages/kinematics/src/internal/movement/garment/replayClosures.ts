import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionMovementClothClosure as Closure,
  IAutoMovieResult,
  IAutoMovieSoftBodyBoundarySample as Boundary,
} from "@automovie/interface";
import { AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

import type { IReplayInput } from "../../playback/IReplayInput";
import type { IClosurePair } from "./IClosurePair";
import type { IGarmentKey } from "./IGarmentKey";

/**
 * Add the declared joins to a private branch of the recorded boundaries.
 * Only the material clock advances physics. The contact pass checks the
 * resulting path, including event instants between solver steps, before
 * publishing it. Releasing the hands leaves the material joins intact.
 */
export function replayClosures(
  source: IReplayInput,
  track: readonly IClosurePair[],
  movement: Pick<Closure, "strokes" | "mechanism">,
  keys: readonly IGarmentKey[],
): IAutoMovieResult<readonly IGarmentKey[], IAutoMovieConstraintError, null> {
  const { domain, boundaries } = source;
  const { strokes, mechanism } = movement;
  const held = new Set<string>();
  const end = keys.at(-1)!;
  let index = 0;
  let travel = 0;
  let active = false;
  const schedule: Boundary[] = [];
  for (const boundary of boundaries) {
    if (boundary.step > end.step) break;
    const time = Math.min(end.time, boundary.step * domain.solver.fixedStepDuration);
    while (index < strokes.length && strokes[index]!.end <= time) {
      const stroke = strokes[index++]!;
      if (stroke.type === "button") {
        if (stroke.close) held.add(stroke.id);
        else held.delete(stroke.id);
      } else if (stroke.type === "zip") travel = stroke.travel;
    }
    const current = strokes[index];
    const at = current?.type === "zip" && time > current.start
      ? travel + (current.travel - travel) * ((time - current.start) / (current.end - current.start))
      : travel;
    if (!held.size && !at) {
      schedule.push(boundary);
      continue;
    }
    const joins = track.filter((pair) => mechanism.type === "buttons"
      ? held.has(pair.id) : at > 0 && pair.distance <= at)
      .map(({ left, right }) => mechanism.type === "buttons" ? { left, right }
        : { left, right, width: mechanism.width });
    active ||= joins.length > 0;
    schedule.push({ ...boundary, joins });
  }
  if (!active) return { success: true, value: keys };
  const result = Soft.prepareReplay(domain, schedule);
  if (!result.success) return result;
  return { success: true, value: keys.map(({ step, time }) => ({
    step, time, positions: result.value.positions(time),
  })) };
}
