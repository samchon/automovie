import type { AutoMovieArchetypeDrawbridge } from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a hinged timber drawbridge as a reusable part. */
export interface IDeclareDrawbridgePartParams
  extends Partial<Record<Exclude<AutoMovieArchetypeDrawbridge.Dimension, "joint">, PartMeasure>> {
  /** Plank count, joint gap, gate sill and far ledge overrides over `DRAWBRIDGE_BUILD`. */
  readonly build?: Partial<AutoMovieArchetypeDrawbridge.IBuild>;

  /** Color overrides over `DRAWBRIDGE_COLORS`. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeDrawbridge.Colored, string>>
  >;
}
