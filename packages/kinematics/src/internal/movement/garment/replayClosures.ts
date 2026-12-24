import type {
  IAutoMovieSoftBodyBoundarySample as Boundary,
  IAutoMovieMotionMovementClothClosure as Closure,
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IGarmentBranch } from "./IGarmentBranch";
import type { IGarmentKey } from "./IGarmentKey";
import type { IState } from "./contracts";
import { replayBranch } from "./replayBranch";

/**
 * Add the declared joins to a private branch of the recorded boundaries.
 * Only the material clock advances physics. The contact pass checks the
 * resulting path, including event instants between solver steps, before
 * publishing it. Releasing the hands leaves the material joins intact.
 *
 * The worked closures of a worn garment leave its fastened ones, so that a
 * stroke can open them, and hold by joins from the approach on.
 */
export function replayClosures(
  source: Parameters<typeof replayBranch>[0],
  { track, engaged, travel: begun }: Pick<IState, "track" | "engaged" | "travel">,
  movement: Pick<Closure, "strokes" | "mechanism">,
  keys: readonly IGarmentKey[],
): IAutoMovieResult<IGarmentBranch, IAutoMovieConstraintError, null> {
  const { domain, boundaries, worn } = source.input;
  const { strokes, mechanism } = movement;
  const held = new Set<string>(engaged);
  const end = keys.at(-1)!;
  let index = 0;
  let travel = begun;
  let active = false;
  const schedule: Boundary[] = [];
  for (const boundary of boundaries) {
    if (boundary.step > end.step) break;
    const time = Math.min(
      end.time,
      boundary.step * domain.solver.fixedStepDuration,
    );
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
    const joins = track.filter((pair) => mechanism.type === "buttons"
      ? held.has(pair.id) : at > 0 && pair.distance <= at)
      .map(({ left, right }) => mechanism.type === "buttons" ? { left, right }
        : { left, right, width: mechanism.width });
    if (!joins.length) {
      schedule.push(boundary);
      continue;
    }
    active = true;
    schedule.push({ ...boundary, joins });
  }
  // A closure that a late stroke shuts after the last step still shows in the keys.
  if (
    !active &&
    !strokes.some((stroke) => stroke.type === "button" ? stroke.close : stroke.type === "zip" && stroke.travel > 0)
  )
    return { success: true, value: { keys, solved: null } };
  return replayBranch(
    source,
    schedule,
    keys,
    worn?.fastened?.filter((id) => !track.some((pair) => pair.id === id)),
  );
}
