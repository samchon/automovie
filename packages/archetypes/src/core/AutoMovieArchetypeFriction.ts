import type { AutoMovieModelMaterial } from "@automovie/interface";

import { valueFrictionArchetype } from "../internal/physical-properties/valueFrictionArchetype";
import { AutoMovieArchetypeMaterial } from "./AutoMovieArchetypeMaterial";

/**
 * Reads cited static and kinetic friction data for supported surface pairs.
 *
 * Producers declare the surfaces of contacting parts and the ground they
 * rest on.
 */
export namespace AutoMovieArchetypeFriction {
  /** What a surface is made of. */
  export type Material = AutoMovieModelMaterial;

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
