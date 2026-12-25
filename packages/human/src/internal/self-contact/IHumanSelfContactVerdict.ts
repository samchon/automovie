import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

import type { IHumanTissuePlace } from "./IHumanTissuePlace";

/** How one region pair of a pose stands against the pose's declarations. */
export interface IHumanSelfContactVerdict {
  /** The two region names, as measured or as declared. */
  regions: readonly [string, string];

  /** The pair's measurement; `null` when a declared pair never met. */
  pair: AutoMovieGeometryMeshInspectionOperations.IRegionContactPair | null;

  /** The declared kind, or `null` for an undeclared pair. */
  declared: "touch" | "press" | null;

  /** Where a crossing pair is pressed deepest, in the order of its regions; `null` without a crossing. */
  places: readonly [IHumanTissuePlace, IHumanTissuePlace] | null;

  /**
   * Metres by which the tissue of both sides may be pressed there; `null`
   * without a crossing, or where the tissue of a side is not known.
   */
  limit: number | null;

  /**
   * `declared` for a declared pair within its kind; `pressed` for a crossing
   * within the limit that nobody declared; `defect` for one that is deeper than
   * the limit, that a `touch` does not admit, or that nobody declared and whose
   * depth or limit is not known; `unmeasured` for a declared press with an
   * unknown depth or limit; `contact` for undeclared regions that touch without
   * crossing; `apart` for a declared pair that never met.
   */
  verdict:
    | "declared"
    | "pressed"
    | "defect"
    | "contact"
    | "apart"
    | "unmeasured";
}
