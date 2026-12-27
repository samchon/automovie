import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
} from "@automovie/interface";

/** Only a single flat panel with no cloth constraints can be placed and carried as a rigid chart. */
export function requiresGarmentDrape(
  cut: IAutoMovieGarmentCut,
  topology: IAutoMovieGarmentTopology,
): boolean {
  return cut.holds.length > 0 || topology.seams.length > 0 ||
    cut.pattern.panels.length > 1 || cut.folds.length > 0 || cut.closures.length > 0 ||
    cut.overlays.length > 0 || topology.panels.some((id) => id !== topology.panels[0]) ||
    Object.values(cut.placements).some(({ around }) => around !== undefined);
}
