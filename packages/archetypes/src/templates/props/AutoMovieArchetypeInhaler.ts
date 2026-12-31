import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { INHALER_BUILD } from "../../internal/templates/props-equipment/legacy/inhaler/INHALER_BUILD";
import { INHALER_COLORS } from "../../internal/templates/props-equipment/legacy/inhaler/INHALER_COLORS";

import { INHALER_REFERENCE } from "../../internal/templates/props-equipment/legacy/inhaler/INHALER_REFERENCE";
import { INHALER_UNITS } from "../../internal/templates/props-equipment/legacy/inhaler/INHALER_UNITS";

import { declareInhalerPart } from "../../internal/templates/props-equipment/legacy/inhaler/declareInhalerPart";


export namespace AutoMovieArchetypeInhaler {
  /** Detail level shared by this template's authored parameter records. */
  interface IDetailOptions {
    readonly detail?: "low" | "high";
  }
/**
   * The affordance ids:
   *
   * - `canister`: the button on top, which goes down by `travel`.
   * - `mouthpiece`: its open end, `+Y` out of it.
   * - `rest`: the underside, `+Y` down, where the thumb holds against the press.
   * - `grip`: the sleeve, held round.
   */
  export type Affordance = "canister" | "mouthpiece" | "rest" | "grip";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: from the foot to the canister's top.
   * - `reach`: from the sleeve's back to the mouthpiece's end.
   * - `width`: across the sleeve.
   * - `travel`: how far the canister goes down.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "reach" | "width" | "travel" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    INHALER_UNITS;

  /**
   * One complete layout for display and for callers without a measured
   * inhaler. Its sizes are estimates that an author can state over.
   */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    ...INHALER_REFERENCE,
    mass: 0.03,
  };

  /** How an inhaler is made, beside its sizes. */
  export interface IBuild {
    /** Height of the sleeve with its foot, of the inhaler's. */
    sleeve: number;

    /** Thickness of the plastic, of the sleeve's width. */
    wall: number;

    /** Diameter of the canister, of the sleeve's width. */
    canister: number;

    /** The mouthpiece: its diameter and its height above the foot, of that width. */
    mouthpiece: { wide: number; above: number };
  }

  /** The build of an inhaler whose author states none; all of it is an estimate. */
  export const BUILD: Readonly<IBuild> = INHALER_BUILD;

  /** What has a color of its own: the `sleeve` with its mouthpiece, the `canister`. */
  export type Colored = "sleeve" | "canister";

  /** The color of each where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = INHALER_COLORS;

  /** The parameters: the mass, and what the author states beside it. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      IDetailOptions {
    /** Kilograms, with what the canister holds. */
    mass: number;

    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `inhaler` when absent. */
    id?: string;

    /** What the inhaler is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a metered-dose inhaler is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What the inhaler is made to, over {@link BUILD}. */
    readonly build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass of the inhaler with its canister, kilograms. */
    readonly kg?: number;
  }

  /** Declare a metered-dose inhaler standing on its foot with `canister` slider and `mouthpiece`. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareInhalerPart(params, REFERENCE);
  }
}
