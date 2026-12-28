import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring an escalator as a reusable part. */
export interface IDeclareEscalatorPartParams
  extends Partial<
    Record<AutoMovieArchetypeEscalator.Drawn | "mass", PartMeasure>
  > {
  /** Inclination in degrees. Default `30`. */
  readonly incline?: number;

  /** KONE speed rating (`0.5`, `0.65`, `0.75` m/s) deciding EN 115-1 transitions when `transition` is omitted. */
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
