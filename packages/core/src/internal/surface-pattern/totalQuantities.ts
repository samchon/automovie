import type {
  IAutoMoviePatternPlacement,
  IAutoMoviePatternQuantities,
  IAutoMoviePatternZoneQuantities,
  IAutoMovieSurfacePattern,
} from "@automovie/interface";

/*
 * The whole pattern's take-off, summed from its zones.
 */
export function totalQuantities(
  pattern: IAutoMovieSurfacePattern,
  placements: readonly IAutoMoviePatternPlacement[],
  zones: readonly IAutoMoviePatternZoneQuantities[],
): IAutoMoviePatternQuantities {
  function sum(
    read: (zone: IAutoMoviePatternZoneQuantities) => number,
  ): number {
    return zones.reduce(
      (total: number, zone: IAutoMoviePatternZoneQuantities): number =>
        total + read(zone),
      0,
    );
  }
  const coveredArea: number = sum(
    (zone: IAutoMoviePatternZoneQuantities): number => zone.coveredArea,
  );
  const consumedArea: number = sum(
    (zone: IAutoMoviePatternZoneQuantities): number => zone.consumedArea,
  );
  const netRegionArea: number = sum(
    (zone: IAutoMoviePatternZoneQuantities): number => zone.netRegionArea,
  );
  const wasteArea: number = consumedArea - coveredArea;
  const jointArea: number = netRegionArea - coveredArea;
  return {
    modules: placements.length,
    whole: sum((zone: IAutoMoviePatternZoneQuantities): number => zone.whole),
    cut: sum((zone: IAutoMoviePatternZoneQuantities): number => zone.cut),
    coveredArea,
    consumedArea,
    wasteArea,
    wasteRatio: consumedArea === 0 ? 0 : wasteArea / consumedArea,
    netRegionArea,
    jointArea,
    jointLength: pattern.joint === 0 ? 0 : jointArea / pattern.joint,
    zones: [...zones],
  };
}
