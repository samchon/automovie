import type { IAutoMovieSolidRailStation } from "../chart/IAutoMovieSolidRailStation";
import type { IAutoMovieSolidRailChord } from "./IAutoMovieSolidRailChord";

/** A tagged part rail request: a chord length or a fixed station. */
export type IAutoMovieSolidRailPartWidth =
  | IAutoMovieSolidRailChord
  | IAutoMovieSolidRailStation;
