import type { IAutoMovieVector3 } from "@automovie/interface";

import { FORMATION_OVERLAP_MEMBER_LIMIT } from "./FORMATION_OVERLAP_MEMBER_LIMIT";
import type { IFormationMemberPoint } from "../validation-shared/IFormationMemberPoint";

/**
 * Enumerate the first min(count,4096) designed slot points.
 *
 * This caps crowd placement work while preserving slot identities.
 *
 * Counts beyond4096 are sampled incompletely.
 *
 * The returned rows describe rest points, not current cue-transformed
 * positions.
 *
 * At most4096 slot queries/rows are produced per fresh identity.
 *
 * Rows belong to the one validation that enumerated them.
 */
export function formationOverlapMembers(
  count: number,
  position: (slot: number) => IAutoMovieVector3,
): ReadonlyArray<IFormationMemberPoint> {
  const members: IFormationMemberPoint[] = Array.from(
    { length: Math.min(count, FORMATION_OVERLAP_MEMBER_LIMIT) },
    (_: unknown, slot: number): { slot: number; point: IAutoMovieVector3 } => ({
      slot,
      point: position(slot),
    }),
  );
  return members;
}
