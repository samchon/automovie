import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { FOAL_MEASURES } from "../../../internal/equine-body-placement/FOAL_MEASURES";
import { createFoalArchetype } from "../../../internal/equine-equipment/createFoalArchetype";
import type { AutoMovieArchetypeEquine } from "./AutoMovieArchetypeEquine";

/** A foal of a measured age, or the author's own at its stated sizes. */
export namespace AutoMovieArchetypeFoal {
  export const ARCHETYPE = "foal";
  /** Six-month weaning boundary in days. */
  export const WEANING = 183;

  /** The measured ages, whose sizes a bare foal of that age takes. */
  export const MEASURES: readonly IMeasure[] = FOAL_MEASURES;

  /** One measured age. */
  export interface IMeasure {
    /** Days from birth. */
    age: number;
    /** Height at the withers, metres. */
    withersHeight: number;
    /** Heart girth, metres. */
    girth: number;
    /** Bare body mass, kilograms. */
    mass: number;
  }

  /** The foal's own sizes, or an age alone. */
  export type IParams = ISpecimen | IAged;

  /** A foal at the sizes measured on it, of any age up to weaning. */
  export type ISpecimen = AutoMovieArchetypeEquine.IParams & {
    /** Days from birth, at most `WEANING`. */
    age: number;
  };

  /**
   * A bare foal of one of the ages of `MEASURES`, at that age's mean sizes and
   * weight. No size is known between two of them, so another age needs the
   * foal's own.
   */
  export type IAged = Omit<
    AutoMovieArchetypeEquine.IParams,
    "withersHeight" | "girth" | "mass" | "tack"
  > & {
    /** Days from birth, one of the ages of `MEASURES`. */
    age: number;
    withersHeight?: undefined;
    girth?: undefined;
    mass?: undefined;
    tack?: undefined;
  };

  /** Declare the body and the equipment worn at rest. */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypeEquine.Affordance> {
    return createFoalArchetype(ARCHETYPE, params, WEANING, seed);
  }
}
