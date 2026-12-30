import type { AutoMovieArchetypeMicrowave } from "../../models/architecture/interior/AutoMovieArchetypeMicrowave";
import type { AutoMovieArchetypeRange } from "../../models/architecture/interior/AutoMovieArchetypeRange";
import type { AutoMovieArchetypeRefrigerator } from "../../models/architecture/interior/AutoMovieArchetypeRefrigerator";
import type { AutoMovieArchetypeWashingMachine } from "../../models/architecture/interior/AutoMovieArchetypeWashingMachine";

/** The dimensions across the four appliance families. */
export type ApplianceDimension =
  | "drumShell"
  | "drumHalfAngle"
  | "drumCorner"
  | AutoMovieArchetypeRefrigerator.Dimension
  | AutoMovieArchetypeRange.Dimension
  | AutoMovieArchetypeMicrowave.Dimension
  | AutoMovieArchetypeWashingMachine.Dimension;
