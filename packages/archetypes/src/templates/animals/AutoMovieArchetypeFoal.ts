import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { FOAL_MEASURES } from "../../internal/templates/equid/equid-body/FOAL_MEASURES";
import { HORSE_BODY } from "../../internal/templates/equid/quadruped-anatomy/HORSE_BODY";
import type { AutoMovieArchetypeEquid } from "./AutoMovieArchetypeEquid";
import { declareFoalPart } from "../../internal/templates/equid/animal-parts/declareFoalPart";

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
  export type ISpecimen = AutoMovieArchetypeEquid.IParams & {
    /** Days from birth, at most `WEANING`. */
    age: number;
  };

  /**
   * A bare foal of one of the ages of `MEASURES`, at that age's mean sizes and
   * weight. No size is known between two of them, so another age needs the
   * foal's own.
   */
  export type IAged = Omit<
    AutoMovieArchetypeEquid.IParams,
    "withersHeight" | "girth" | "mass" | "tack"
  > & {
    /** Days from birth, one of the ages of `MEASURES`. */
    age: number;
    withersHeight?: undefined;
    girth?: undefined;
    mass?: undefined;
    tack?: undefined;
  };


  /** Reference measurements in days, metres and kilograms. */
  export const REFERENCE = {
    body: HORSE_BODY,
    age: 0,
    withersHeight: 0.9235,
    girth: 0.7504,
    mass: 34.31,
    saddleBehind: 0.45,
  } as const;

  /** What an author may state of a foal that is one part. */
  export type IPartParams = AutoMovieArchetypeEquid.IPartParams;

  /**
   * Declare a foal as one part, as `AutoMovieArchetypeEquid.part` does, at a newborn's sizes
   * where its author states none. For another age state the sizes of that row of
   * {@link MEASURES}, or the foal's own.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFoalPart(params, REFERENCE);
  }
}
