import type { IAutoMovieSceneCollision } from "@automovie/interface";
import { pairKey } from "./pairKey";

/*
 * Validate declared windows and retain the tightest active whole-part depth per
 * pair.
 */
export function activeAllowances(
  entries: readonly IAutoMovieSceneCollision.IAllowance[],
  seconds: number,
): Map<string, number> {
  const active: Map<string, number> = new Map();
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
    const key: string = pairKey(entry.first, entry.second);
    const previous: number | undefined = active.get(key);
    active.set(
      key,
      previous === undefined
        ? entry.maxPenetration
        : Math.min(previous, entry.maxPenetration),
    );
  }
  return active;
}
