import type { IAutoMovieFormationPlacement } from "@automovie/interface";
import { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEnginePopulationFormation } from "../../populationRuntime/AutoMovieEnginePopulationFormation";
import { FORMATION_OVERLAP_MEMBER_LIMIT } from "./FORMATION_OVERLAP_MEMBER_LIMIT";
import type { IFormationMemberPoint } from "./IFormationMemberPoint";

/*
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
  formation: IAutoMovieFormationPlacement,
): ReadonlyArray<IFormationMemberPoint> {
  const members: IFormationMemberPoint[] = Array.from(
    { length: Math.min(formation.count, FORMATION_OVERLAP_MEMBER_LIMIT) },
    (_: unknown, slot: number): { slot: number; point: IAutoMovieVector3 } => ({
      slot,
      point: AutoMovieEnginePopulationFormation.formationSlotPosition(formation, slot),
    }),
  );
  return members;
}
