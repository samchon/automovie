import type { IAutoMovieSceneCollision } from "@automovie/interface";

import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";

/**
 * Validate windows and index the tightest active whole-part depth by ordered
 * part paths.
 */
export function activeAllowances(
  entries: readonly IAutoMovieSceneCollision.IAllowance[],
  seconds: number,
): ReadonlyMap<string, ReadonlyMap<string, number>> {
  const active: Map<string, Map<string, number>> = new Map();
  for (const entry of entries) {
    if (
      entry.first === entry.second ||
      entry.startSeconds >= entry.endSeconds ||
      entry.maxPenetration < 0 ||
      [entry.firstJoints, entry.secondJoints].some(
        (joints: readonly string[] | undefined): boolean =>
          joints !== undefined && joints.length === 0,
      )
    )
      throw new Error("Invalid named scene collision allowance");
    if (seconds < entry.startSeconds || seconds >= entry.endSeconds) continue;
    // A joint-scoped window covers part of a drawn surface; whole-part shapes
    // cannot attribute their contact to joints, so it never relaxes them.
    if (entry.firstJoints !== undefined || entry.secondJoints !== undefined)
      continue;
    const [first, second]: [string, string] =
      AutoMovieEngineText.compareCodeUnits(entry.first, entry.second) < 0
        ? [entry.first, entry.second]
        : [entry.second, entry.first];
    let depths: Map<string, number> | undefined = active.get(first);
    if (depths === undefined) {
      depths = new Map();
      active.set(first, depths);
    }
    const previous: number | undefined = depths.get(second);
    depths.set(
      second,
      previous === undefined
        ? entry.maxPenetration
        : Math.min(previous, entry.maxPenetration),
    );
  }
  return active;
}
