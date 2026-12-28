import type { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a playground swing as a reusable part. */
export interface IDeclareSwingPartParams
  extends Partial<Record<AutoMovieArchetypeSwing.Dimension, PartMeasure>> {
  /** Color overrides over `FIXTURE_COLORS.swing`. */
  readonly colors?: Readonly<
    Partial<Record<"frame" | "seat" | "chain", string>>
  >;
}
