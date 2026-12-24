import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

/** How one region pair of a pose stands against the pose's declarations. */
export interface IHumanSelfContactVerdict {
  /** The two region names, as measured or as declared. */
  regions: readonly [string, string];

  /** The pair's measurement; `null` when a declared pair never met. */
  pair: AutoMovieGeometryMeshInspectionOperations.IRegionContactPair | null;

  /** The declared kind, or `null` for an undeclared pair. */
  declared: "touch" | "press" | null;

  /**
   * `declared` for a declared pair within its kind; `defect` for a crossing
   * no declaration admits or a press deeper than
   * `HUMANOID_SKIN_GIVE`, `contact` for undeclared regions
   * that touch without crossing; `apart` for a declared pair that never met;
   * `unmeasured` for a declared press whose depth could not be read.
   */
  verdict: "declared" | "defect" | "contact" | "apart" | "unmeasured";
}
