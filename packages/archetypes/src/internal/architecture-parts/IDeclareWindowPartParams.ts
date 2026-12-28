import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a casement, hung or sliding window as a reusable part. */
export interface IDeclareWindowPartParams
  extends Partial<Record<AutoMovieArchetypeWindow.Dimension, PartMeasure>> {
  /** Sash kind (`"casement"`, `"hung"`, `"sliding"`). Default `"casement"`. */
  readonly kind?: AutoMovieArchetypeWindow.Kind;

  /** Build dimensions over `WINDOW_BUILD`. */
  readonly build?: Partial<AutoMovieArchetypeWindow.IBuild>;

  /** Color overrides over `WINDOW_COLORS`. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeWindow.Colored, string>>
  >;
}
