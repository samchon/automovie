export interface IFilmStageResult {
  /** Texture allocations, or null when no settings give the raster. */
  targets: number | null;

  /** Their bytes, or null when no settings give the raster. */
  bytes: number | null;

  /** Further draw calls, or null when glare's raster is unknown. */
  drawCalls: number | null;

  /** Further triangles, or null when glare's raster is unknown. */
  triangles: number | null;
}
