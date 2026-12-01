import type { IAutoMovieFormationPlacement } from "@automovie/interface";
import { AutoMovieEnginePopulationFormation } from "../../populationRuntime/AutoMovieEnginePopulationFormation";
import { FORMATION_GROUND_SUPPORT_DIRECTIONS } from "./FORMATION_GROUND_SUPPORT_DIRECTIONS";
import type { IFormationMemberPoint } from "./IFormationMemberPoint";
import type { IPlanDirection } from "./IPlanDirection";

/*
 * Scan slots and keep the actual maximizing member in each of16 XZ support
 * directions, deduplicating shared maxima.
 *
 * Measured members replace box corners that may not belong to the formation.
 *
 * Only sampled directional extrema are checked.
 *
 * Returned rows pair slot identity with designed world points.
 *
 * N slots times16 fixed directions cost O(N), returning at most16 distinct
 * members.
 *
 * Each call measures the placement afresh; no row outlives the call.
 */
export function formationGroundMembers(
  formation: IAutoMovieFormationPlacement,
): IFormationMemberPoint[] {
  const looks: IPlanDirection[] = Array.from(
    { length: FORMATION_GROUND_SUPPORT_DIRECTIONS },
    (_: unknown, index: number): { x: number; z: number } => {
      const radians: number =
        (2 * Math.PI * index) / FORMATION_GROUND_SUPPORT_DIRECTIONS;
      return { x: Math.cos(radians), z: Math.sin(radians) };
    },
  );
  const furthest: number[] = looks.map((): number => Number.NEGATIVE_INFINITY);
  const outermost: (IFormationMemberPoint | null)[] = looks.map(
    (): IFormationMemberPoint | null => null,
  );
  // One record per slot rather than per direction, so a formation of a hundred
  // thousand members is asked for each of them once. A member outermost in
  // several directions is the same object in each, which is what the set below
  // dedupes on.
  for (let slot: number = 0; slot < formation.count; ++slot) {
    const member: IFormationMemberPoint = {
      slot,
      point: AutoMovieEnginePopulationFormation.formationSlotPosition(formation, slot),
    };
    for (let index: number = 0; index < looks.length; ++index) {
      const look: IPlanDirection = looks[index]!;
      const reach: number = member.point.x * look.x + member.point.z * look.z;
      if (reach <= furthest[index]!) continue;
      furthest[index] = reach;
      outermost[index] = member;
    }
  }
  // A type predicate rather than a plain test: `filter` does not narrow on
  // its own, so the null the loop starts from would travel into every
  // consumer of a member's slot.
  const members: IFormationMemberPoint[] = [
    ...new Set(
      outermost.filter(
        (
          member: IFormationMemberPoint | null,
        ): member is IFormationMemberPoint => member !== null,
      ),
    ),
  ];
  return members;
}
