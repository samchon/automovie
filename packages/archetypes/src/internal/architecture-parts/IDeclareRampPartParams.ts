import type { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring an inclined ramp with top landing and handrails as a part. */
export interface IDeclareRampPartParams
  extends Partial<
    Record<Exclude<AutoMovieArchetypeRamp.Dimension, "run" | "length">, PartMeasure>
  > {
  /** Handrail sides while facing uphill along `+Z`. Default `"both"`. */
  readonly rail?: AutoMovieArchetypeRamp.Rail;

  /** Landing depth, handrail extension and post spacing over `RAMP_BUILD`. */
  readonly build?: Partial<AutoMovieArchetypeRamp.IBuild>;

  /** Color overrides over `RAMP_COLORS`. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeRamp.Colored, string>>
  >;
}
