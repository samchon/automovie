import type { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a full or low wall (intact or coursed masonry) as a reusable part. */
export interface IDeclareWallPartParams
  extends Partial<Record<AutoMovieArchetypeWall.Dimension, PartMeasure>> {
  /** Named wall kind (`"full"` or `"low"`). Ignored when `form` is provided. Default `"full"`. */
  readonly kind?: AutoMovieArchetypeWall.Kind;

  /** Custom wall traits overriding `kind`. */
  readonly form?: AutoMovieArchetypeWall.IForm;

  /** Optional masonry breach zone; lays the wall in half-bond blocks with chipped corners in high detail. */
  readonly breach?: AutoMovieArchetypeWall.IBreach;

  /** Color overrides for the wall surface. */
  readonly colors?: Readonly<Partial<Record<"wall", string>>>;
}
