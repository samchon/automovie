import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { TENT_BANDS } from "../../internal/outdoor-structures/TENT_BANDS";

import { TENT_UNITS } from "../../internal/outdoor-structures/TENT_UNITS";
import { createTentArchetype } from "../../internal/outdoor-structures/createTentArchetype";
import { kindsOf } from "../../internal/authored-measures/kindsOf";

/** Constructs the tent archetype from its recipe. */
export namespace AutoMovieArchetypeTent {
  /**
   * A relief family tent: UNHCR's family tent, a hollow ridge tent of cloth with
   * a vestibule at each end and an inner tent, whose doors stand open.
   *
   * A performer walks in through an outer door and an inner one. The poles, guy
   * lines, door flaps and windows are not drawn; the mass is the packed tent's
   * and includes them. A `specimen` is a tent of the same form in its author's
   * sizes.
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
  export const KINDS: readonly Kind[] = kindsOf<Kind>({ reliefFamily: true });

  /**
   * The affordance ids: outer vestibule doors (`frontDoor`, `backDoor`) and
   * the inner tent's doors (`frontInnerDoor`, `backInnerDoor`).
   */
  export type Affordance =
    | "frontDoor"
    | "backDoor"
    | "frontInnerDoor"
    | "backInnerDoor";

  /**
   * The free dimensions, metres unless stated (`mass` in kg).
   *
   * `width`, `ridge`, `centre` and `wall` size the outer tent between its
   * vestibules, `base` its length over both and `endWidth` their far ends. The
   * outer doors are `doorWidth` by `door`. The `cabin` sizes are the inner
   * tent's, `innerWidth` and `innerHeight` its doors', and `canvas` is the
   * thickness of every sheet.
   */
  export type Dimension =
    | "width"
    | "ridge"
    | "centre"
    | "wall"
    | "base"
    | "endWidth"
    | "door"
    | "doorWidth"
    | "cabinWidth"
    | "cabinLength"
    | "cabinCentre"
    | "cabinWall"
    | "innerWidth"
    | "innerHeight"
    | "canvas"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TENT_UNITS;

  /**
   * Where a tent's sizes come from: `published` draws them from UNHCR's drawing,
   * `specimen` takes the author's own and requires each.
   */
  export type Source = "published" | "specimen";

  /**
   * Source location, kind, source and any free dimension, inside its band where
   * the source is published.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Where the production declares this model. */
    location: IAutoMovieCompilerLocation;

    /** Which tent. */
    kind: Kind;

    /** Where its sizes come from; `published` when absent. */
    source?: Source;

    /** The model's id, unique in a scene; `tent` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<Dimension, IAutoMovieModelBand>>>
  > = TENT_BANDS;
}
