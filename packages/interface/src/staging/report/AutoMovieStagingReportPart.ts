import type { IAutoMovieStagingSampling } from "./IAutoMovieStagingSampling";

/**
 * A part of the report that costs more than the check of the motion and that no picture needs.
 * It is worked out only when the staging asks for it.
 *
 * - `near`: pairs of bodies that came near each other and kept their distance all the same.
 * - `effort`: the share of its strength that each coordinate needs, as a limit of its rig.
 * - `comfort`: how easy the poses were for each body.
 * - `corrections`: how far the played motion left its base or the way that was laid.
 * - `removed`: which share of each addition the corrections took away.
 */
export type AutoMovieStagingReportPart =
  | "near"
  | "effort"
  | "comfort"
  | "corrections"
  | "removed"
  | IAutoMovieStagingSampling.ICoordinate
  | IAutoMovieStagingSampling.IContact;
