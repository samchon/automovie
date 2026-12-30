import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring an escalator as a reusable part. */
export interface IDeclareEscalatorPartParams
  extends Partial<
    Record<AutoMovieArchetypeEscalator.Drawn | "mass", PartMeasure>
  > {
  /** Inclination in degrees, default 30. Supply custom transitions for an unrated incline. */
  readonly incline?: number;

  /** Speed rating in m/s, default 0.5. A rated 35 degree incline requires 0.5 m/s and at most 6 m of rise. Stated transitions supersede the rating. */
  readonly speed?: AutoMovieArchetypeEscalator.Speed;

  /** Custom horizontal step count and upper/lower transition radii. */
  readonly transition?: AutoMovieArchetypeEscalator.ITransition;

  /** Landing plate thickness in metres. Default `0.05`. */
  readonly plate?: number;

  /** Landing depth along Z in metres. Default `1`. */
  readonly landing?: number;

  /** Lateral distance from step edge to handrail centre in metres. Default `0.1`. */
  readonly railOffset?: number;

  /** Handrail diameter in metres. Default `0.08`. */
  readonly railDiameter?: number;

  /** Step pitch, return radius, skirt and balustrade overrides over `ESCALATOR_BUILD`. */
  readonly build?: Partial<AutoMovieArchetypeEscalator.IBuild>;

  /** Color overrides over `ESCALATOR_COLORS`. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeEscalator.Colored, string>>
  >;
}
