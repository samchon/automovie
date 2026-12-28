import type { AutoMovieArchetypeMovingWalkway } from "../../models/architecture/building/AutoMovieArchetypeMovingWalkway";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a horizontal moving walkway as a reusable part. */
export interface IDeclareMovingWalkwayPartParams
  extends Partial<Record<AutoMovieArchetypeMovingWalkway.Dimension, PartMeasure>> {
  /** Landing plate thickness in metres. Default `0.05`. */
  readonly plate?: number;

  /** Entry/exit landing depth along Z in metres. Default `1`. */
  readonly landing?: number;

  /** Lateral offset from pallet edge to handrail centre in metres. Default `0.1`. */
  readonly railOffset?: number;

  /** Handrail diameter in metres. Default `0.08`. */
  readonly railDiameter?: number;

  /** Pallet pitch and return radius overrides over `MOVING_WALKWAY_BUILD`. */
  readonly pallets?: Partial<AutoMovieArchetypeMovingWalkway.IPallets>;

  /** Skirt and balustrade overrides over `MOVING_WALKWAY_SIDES`. */
  readonly sides?: Partial<AutoMovieArchetypeMovingWalkway.ISides>;

  /** Color overrides over `MOVING_WALKWAY_COLORS`. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeMovingWalkway.Colored, string>>
  >;
}
