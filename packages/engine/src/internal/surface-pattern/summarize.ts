import type {
  IAutoMoviePatternPlacement,
  IAutoMoviePatternZoneQuantities,
} from "@automovie/interface";

/*
 * One zone's take-off from its own placements and net region area.
 */
export function summarize(
  zone: string,
  placements: readonly IAutoMoviePatternPlacement[],
  netRegionArea: number,
): IAutoMoviePatternZoneQuantities {
  let coveredArea: number = 0;
  let consumedArea: number = 0;
  let whole: number = 0;
  for (const placement of placements) {
    coveredArea += placement.area;
    consumedArea += placement.size.u * placement.size.v;
    if (placement.cut === "none") ++whole;
  }
  return {
    zone,
    modules: placements.length,
    whole,
    cut: placements.length - whole,
    coveredArea,
    consumedArea,
    wasteArea: consumedArea - coveredArea,
    netRegionArea,
  };
}
