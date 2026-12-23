import type { IAutoMovieSolidRailStation } from "../chart/IAutoMovieSolidRailStation";
import type { IAutoMovieSolidRailChord } from "./IAutoMovieSolidRailChord";

/**
 * A part rail request: a chord length or a fixed station. A fixed station
 * requires station mode and must lie strictly toward the kept side of the
 * intersection point.
 */
export type IAutoMovieSolidRailPartWidth =
  | IAutoMovieSolidRailChord
  | IAutoMovieSolidRailStation;
