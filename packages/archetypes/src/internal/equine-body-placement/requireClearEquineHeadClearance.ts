import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { IEquineHeadClearanceSegment } from "./IEquineHeadClearanceSegment";

/**
 * Refuse an axial overlap of a moving bar with a bar that does not bear the
 * target; touching is clear.
 * @param archetype The equid's archetype id, for the refusal.
 * @param moving The head or neck bar.
 * @param other The forelimb bar.
 * @param point The reach target, for the refusal.
 * @throws {AutoMovieArchetypeRefusal} On an overlap.
 */
export function requireClearEquineHeadClearance(
  archetype: string,
  moving: IEquineHeadClearanceSegment,
  other: IEquineHeadClearanceSegment,
  point: IAutoMovieVector3,
): void {
  const gap: number =
    AutoMovieEngineMath.segmentSegmentDistance(
      moving.from,
      moving.to,
      other.from,
      other.to,
    ) -
    moving.radius -
    other.radius;
  if (gap < 0)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype,
      axis: "target",
      value: point,
      feasible: null,
      reason: `the ${moving.id} reaches the target only through the ${other.id}, by ${-gap} m`,
      fix: "Place the target where the muzzle can reach it clear of the forelimbs.",
    });
}
