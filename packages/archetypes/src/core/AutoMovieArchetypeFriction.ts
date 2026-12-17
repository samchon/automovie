import { valueFrictionArchetype } from "../internal/physical-properties/valueFrictionArchetype";
import { AutoMovieArchetypeMaterial } from "./AutoMovieArchetypeMaterial";

/**
 * Reads cited static and kinetic friction data for supported surface pairs.
 *
 * Producers declare the surfaces of contacting parts and the ground they
 * rest on.
 */
export namespace AutoMovieArchetypeFriction {
  /**
   * What a surface is made of:
   *
   * - `rubber`: a tyre or a rubber foot.
   * - `wood`: bare wood, including a wooden wheel's rim.
   * - `steel`: steel or iron, including an iron-shod wheel's tyre.
   * - `leather`: leather, as a strap or a grip.
   * - `teflon`: PTFE.
   * - `sole`: a shoe's sole.
   * - `hoof`: a shod hoof, its horseshoe.
   * - `ice`: ice.
   * - `concrete`, `asphalt`, `stone`, `brick`: grounds; `stone` includes cobbles.
   * - `felt`: a tennis ball's felt cover.
   */
  export type Material =
    | "rubber"
    | "wood"
    | "steel"
    | "leather"
    | "teflon"
    | "sole"
    | "hoof"
    | "ice"
    | "concrete"
    | "asphalt"
    | "stone"
    | "brick"
    | "felt";

  /**
   * Default ground for a producer that declares its resting surface.
   */
  export const GROUND: Material = "concrete";

  /** The source-backed coefficients shared with the material catalogue. */
  export type ICoefficients = AutoMovieArchetypeMaterial.IFriction;

  /** A coefficient's measured or authored minimum and maximum. */
  export interface IRange {
    /** Smallest coefficient. */
    readonly minimum: number;

    /** Largest coefficient. */
    readonly maximum: number;
  }

  /**
   * Every measured pair, keyed by its two materials in alphabetical order
   * joined by `/`.
   */
  export const PAIRS: Readonly<Record<string, ICoefficients>> =
    AutoMovieArchetypeMaterial.FRICTION;

  /**
   * Returns a single coefficient or the arithmetic midpoint of its range.
   *
   * @param value A coefficient or its range, with named minimum and maximum.
   * @returns The value.
   */
  export function value(value: number | IRange): number {
    return valueFrictionArchetype(value);
  }
}
