import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { ofQuadrupedGaitArchetype } from "./ofQuadrupedGaitArchetype";
import { scaleQuadrupedGaitArchetype } from "./scaleQuadrupedGaitArchetype";

/** Reads a gait's inclusive speed interval at the supplied height. */
export function rangeQuadrupedGaitArchetype(
  species: AutoMovieArchetypeQuadrupedGait.ClockSource,
  gait: AutoMovieArchetypeQuadrupedGait.Gait,
  withers: number = species.table.reference,
): AutoMovieArchetypeQuadrupedGait.IRangeResult {
  const rows: readonly IAutoMovieGaitTable.IRow[] = ofQuadrupedGaitArchetype(
    species,
    gait,
  ).rows;
  const by: number = scaleQuadrupedGaitArchetype(species, withers);
  return {
    minimum: rows[0]!.speed * by,
    maximum: rows[rows.length - 1]!.speed * by,
  };
}
