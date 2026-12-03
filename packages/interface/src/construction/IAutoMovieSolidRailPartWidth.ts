import type { IAutoMovieSolidRailChord } from "./IAutoMovieSolidRailChord";
import type { IAutoMovieSolidRailStation } from "./IAutoMovieSolidRailStation";

/** A tagged part rail request: a chord length or a fixed station. */
export type IAutoMovieSolidRailPartWidth =
  | IAutoMovieSolidRailChord
  | IAutoMovieSolidRailStation;
