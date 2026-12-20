import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { TENT_BANDS } from "../../internal/outdoor-structures/TENT_BANDS";
import { TENT_SLAB } from "../../internal/outdoor-structures/TENT_SLAB";
import { TENT_UNITS } from "../../internal/outdoor-structures/TENT_UNITS";
import { createTentArchetype } from "../../internal/outdoor-structures/createTentArchetype";

/** Constructs the tent archetype from its recipe. */
export namespace AutoMovieArchetypeTent {
  /**
   * A relief family tent: UNHCR's eco-design family tent, a ridge tent with a
   * vestibule at each end.
   *
   * @param params Source location, kind and any dimension the author fixes.
   * @param seed Draws within each free dimension's band.
   * @returns The tent model declaration.
   */
  export function create(
    params: AutoMovieArchetypeTent.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTent.Affordance,
    AutoMovieArchetypeTent.Dimension
  > {
    return createTentArchetype(params, seed);
  }

  /** The kinds: `reliefFamily`, UNHCR's relief family tent. */
  export type Kind = "reliefFamily";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["reliefFamily"];

  /**
   * A roof slab's thickness as a share of the frame's width: a construction
   * detail no act reads.
   */
  export const SLAB: number = TENT_SLAB;

  /**
   * The affordance ids: outer vestibule doors (`frontDoor`, `backDoor`) and
   * inner frame doors (`frontInnerDoor`, `backInnerDoor`).
   */
  export type Affordance =
    | "frontDoor"
    | "backDoor"
    | "frontInnerDoor"
    | "backInnerDoor";

  /** The free dimensions, metres unless stated (`mass` in kg). */
  export type Dimension =
    | "width"
    | "ridge"
    | "centre"
    | "wall"
    | "base"
    | "endWidth"
    | "door"
    | "doorWidth"
    | "innerWidth"
    | "innerHeight"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TENT_UNITS;

  /** Source location, kind and any free dimension fixed inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Where the production declares this model. */
    location: IAutoMovieCompilerLocation;

    /** Which tent. */
    kind: Kind;

    /** The model's id, unique in a scene; `tent` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<Dimension, IAutoMovieModelBand>>>
  > = TENT_BANDS;
}
