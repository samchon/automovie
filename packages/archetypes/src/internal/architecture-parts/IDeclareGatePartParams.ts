import type { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a turnstile or speed gate as a reusable part. */
export interface IDeclareGatePartParams
  extends Partial<Record<AutoMovieArchetypeGate.Dimension, PartMeasure>> {
  /** Gate arrangement (`"turnstile"` or `"speedGate"`). Default `"turnstile"`. */
  readonly kind?: AutoMovieArchetypeGate.Kind;

  /** Catalogue nominal lane width in mm (`"457"`..`"559"` or `"615"`/`"915"`). */
  readonly lane?: AutoMovieArchetypeGate.Passage;

  /** Whether dimensions follow published specs or author specimen figures. Default `"published"`. */
  readonly sizes?: "published" | "specimen";

  /** Hub and wing build dimensions over `GATE_BUILD`. */
  readonly build?: Partial<AutoMovieArchetypeGate.IBuild>;

  /** Color overrides over `GATE_COLORS`. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeGate.Colored, string>>
  >;
}
