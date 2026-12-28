import type { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a playground seesaw as a reusable part. */
export interface IDeclareSeesawPartParams
  extends Partial<Record<AutoMovieArchetypeSeesaw.Dimension, PartMeasure>> {
  /** Color overrides over `FIXTURE_COLORS.seesaw`. */
  readonly colors?: Readonly<
    Partial<Record<"post" | "beam" | "seat" | "handle", string>>
  >;
}
