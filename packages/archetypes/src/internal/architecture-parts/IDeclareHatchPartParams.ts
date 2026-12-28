import type { AutoMovieArchetypeHatch } from "../../models/architecture/building/AutoMovieArchetypeHatch";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a hinged steel roof hatch as a reusable part. */
export interface IDeclareHatchPartParams
  extends Partial<Record<AutoMovieArchetypeHatch.Dimension, PartMeasure>> {
  /** Custom hatch dimensions over `HATCH_DATA_HATCH`. */
  readonly build?: Partial<AutoMovieArchetypeHatch.IBuild>;

  /** Curb and cover color as `#rrggbb`. */
  readonly color?: string;
}
