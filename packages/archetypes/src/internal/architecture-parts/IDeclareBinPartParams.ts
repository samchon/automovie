import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a wheeled bin or front-load dumpster as a reusable part. */
export interface IDeclareBinPartParams
  extends Partial<Record<AutoMovieArchetypeBin.Dimension, PartMeasure>> {
  /** Container kind (`"wheelieBin"` or `"dumpster"`). Default `"wheelieBin"`. */
  readonly kind?: AutoMovieArchetypeBin.Kind;

  /** Published catalogue model (`"240L"`/`"360L"` or `"2yd"`/`"3yd"`). */
  readonly model?: AutoMovieArchetypeBin.Model;

  /** Color overrides for body, wheels or lid. */
  readonly colors?: Readonly<Partial<Record<"body" | "wheel" | "lid", string>>>;
}
