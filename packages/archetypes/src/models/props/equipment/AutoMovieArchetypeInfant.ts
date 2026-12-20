import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieCompilerLocation } from "@automovie/interface";

import { INFANT_UNITS } from "../../../internal/handheld-accessories/INFANT_UNITS";
import { createInfantArchetype } from "../../../internal/handheld-accessories/createInfantArchetype";

/** Constructs the infant archetype from its recipe. */
export namespace AutoMovieArchetypeInfant {
  /**
   * A swaddled infant: a coarse bundle with a head, carried as a prop. Its
   * origin is the seat, the bottom of the bundle, with `+Y` along the body
   * toward the head and `+Z` out of the face. `seat` is where a hand takes the
   * bundle from below; `nape` and `back` are the support sites behind the neck
   * and the back, facing `-Z`; `mouth` is the teat's place, facing `+Z`; `head`
   * the head's centre.
   *
   * @param params Measured prop, including the head in the total mass.
   * @param seed Optional draw identity. All measurements are supplied.
   * @returns A model declaration with support and feeding contacts.
   */
  export function create(
    params: AutoMovieArchetypeInfant.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeInfant.Affordance,
    AutoMovieArchetypeInfant.Dimension
  > {
    return createInfantArchetype(params, seed);
  }

  /* The infant's dimensions and sites. */
  /**
   * The affordance ids. The bundle's origin is its bottom, with `+Y` along the
   * body toward the head and `+Z` out of the face:
   *
   * - `seat`: the bundle's bottom at the origin, a full-width handle a hand takes
   *   from below in a power grip round the bundle's depth, its `+Y` down
   *   and its `+X` along `X`.
   * - `nape`: the support behind the neck, at the top of the body on its `-Z`
   *   side, a full-width surface whose `+Y` points out along `-Z`, where a hand
   *   cradles the neck.
   * - `back`: the support behind the back, 55% of the way up the body on its `-Z`
   *   side, a full-width surface whose `+Y` points out along `-Z`.
   * - `mouth`: the mouth on the face, a socket whose `+Y` points out along `+Z`,
   *   where a bottle's teat goes.
   * - `head`: the head's centre, an unrotated socket.
   */
  export type Affordance = "seat" | "nape" | "back" | "mouth" | "head";

  /** Crown-to-seat length, head diameter and bundle spans in metres, total and head masses in kilograms. */
  export type Dimension = "length" | "head" | "width" | "depth" | "mass" | "headMass";

  /** Scene identity and fixed dimensions. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    /** Scene subject id. */
    id?: string;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = INFANT_UNITS;
}
