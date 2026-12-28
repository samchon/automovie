import type { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a straight stair flight with landing and handrails as a part. */
export interface IDeclareStairsPartParams
  extends Partial<
    Record<Exclude<AutoMovieArchetypeStairs.Dimension, "slant">, PartMeasure>
  > {
  /** Number of risers (including the final rise onto the landing, >= 2). Default `7`. */
  readonly steps?: number;

  /** Handrail sides while facing uphill along `+Z`. Default `"both"`. */
  readonly rail?: AutoMovieArchetypeStairs.Rail;

  /** Occupancy width class (`"under50"` or `"over50"`). Default `"over50"`. */
  readonly occupancy?: AutoMovieArchetypeStairs.Occupancy;

  /** Handrail clearance and top extension overrides over `STAIRS_BUILD`. */
  readonly build?: Partial<AutoMovieArchetypeStairs.IBuild>;

  /** Color overrides over `STAIRS_COLORS`. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeStairs.Colored, string>>
  >;
}
