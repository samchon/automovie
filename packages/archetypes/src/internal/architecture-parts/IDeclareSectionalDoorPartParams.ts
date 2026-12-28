import type { AutoMovieArchetypeSectionalDoor } from "../../models/architecture/building/AutoMovieArchetypeSectionalDoor";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a multi-panel sectional door as a reusable part. */
export interface IDeclareSectionalDoorPartParams
  extends Partial<Record<AutoMovieArchetypeSectionalDoor.Dimension, PartMeasure>> {
  /** Panel count, track bend, side clearance and handle overrides over `SECTIONAL_DOOR_BUILD`. */
  readonly build?: Partial<AutoMovieArchetypeSectionalDoor.IBuild>;

  /** Color overrides over `SECTIONAL_DOOR_COLORS`. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeSectionalDoor.Colored, string>>
  >;
}
