import type {
  IAutoMovieFormationDesign,
  IAutoMoviePlacementSummary,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";
import type { IGroundedFormation } from "./IGroundedFormation";
import { reachesFootprint } from "./reachesFootprint";
import { summarizeCompiledSlotRange } from "./summarizeCompiledSlotRange";

const prepareFormationSlotPosition = AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition;

/**
 * Bind one formation to the terrain its members stand on.
 *
 * The snapshot is the surfaces whose extent reaches the formation's own
 * footprint, in declared order. Reaching is decided on the ground plan alone: a
 * surface whose XZ extent misses the footprint box cannot be under any member,
 * so dropping it is sound, and keeping the rest whole is what lets a consumer
 * answer heights from the compiled record without the world beside it.
 *
 * The footprint is measured with no terrain, which is exactly right: relief
 * moves members up and down, never sideways, so the ground plan is the same
 * before and after. That flat pass is also the finished summary whenever
 * nothing relieves it, so a production on level ground pays for no extra work.
 */
export function groundFormation(
  formation: IAutoMovieFormationDesign,
  surfaces: readonly IAutoMovieWorldSurface[],
): IGroundedFormation {
  const flat: IAutoMovieFormationDesign & { ground: never[] } = {
    ...formation,
    ground: [],
  };
  if (surfaces.length === 0)
    return { formation: flat, ground: [], footprint: null };
  const footprint: IAutoMoviePlacementSummary = summarizeCompiledSlotRange(
    0,
    formation.count,
    prepareFormationSlotPosition(flat),
  );
  const ground: IAutoMovieWorldSurface[] = surfaces.filter(
    (surface: IAutoMovieWorldSurface): boolean =>
      reachesFootprint(surface.polygon, footprint.bounds),
  );
  return ground.length === 0
    ? { formation: flat, ground: [], footprint }
    : { formation: { ...formation, ground }, ground, footprint: null };
}
