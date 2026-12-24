import type { IAutoMovieRigBendTable } from "./IAutoMovieRigBendTable";
import type { IAutoMovieRigBendToward } from "./IAutoMovieRigBendToward";
import type { IAutoMovieRigBendTravel } from "./IAutoMovieRigBendTravel";

/** A rule for the turn of a chain about the line between its two fixed ends. */
export type IAutoMovieRigBend =
  | IAutoMovieRigBendToward
  | IAutoMovieRigBendTravel
  | IAutoMovieRigBendTable;
