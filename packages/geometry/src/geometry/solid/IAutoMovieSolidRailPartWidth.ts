import type { IAutoMovieSolidRailChord } from "./IAutoMovieSolidRailChord";
import type { IAutoMovieSolidRailStation } from "./IAutoMovieSolidRailStation";

/**
 * A part rail request: a chord length or a fixed station. A fixed station
 * requires station mode and must lie strictly toward the kept side of the
 * intersection point.
 */
export type IAutoMovieSolidRailPartWidth =
  | IAutoMovieSolidRailChord
  | IAutoMovieSolidRailStation;
