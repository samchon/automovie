import type { AutoMovieArchetypeLoadingTower } from "../../models/architecture/structure/AutoMovieArchetypeLoadingTower";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a wheeled timber loading tower as a reusable part. */
export interface IDeclareLoadingTowerPartParams
  extends Partial<Record<AutoMovieArchetypeLoadingTower.Dimension, PartMeasure>> {
  /** Color overrides over `FIXTURE_COLORS.loadingTower`. */
  readonly colors?: Readonly<
    Partial<Record<"timber" | "floor" | "trim" | "hub", string>>
  >;
}
