import type { prepareExposureLookup } from "../exposure/prepareExposureLookup";
import type { IShotReader } from "../reader/IShotReader";

/**
 * Precomputed per-check inspection invariants hoisted out of the per-sample
 * loop by `inspectFilm` (exposure frame index, target region and excluded
 * body indices).
 */
export interface IPreparedInspectionContext {
  readonly exposureLookup?: ReturnType<typeof prepareExposureLookup>;
  readonly region?: IShotReader["binding"]["shot"]["subjects"][number];
  readonly excluded?: ReadonlySet<number>;
}
