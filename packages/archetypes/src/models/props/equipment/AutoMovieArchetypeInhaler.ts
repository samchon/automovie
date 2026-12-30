import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { INHALER_BUILD } from "../../../internal/inhaler/INHALER_BUILD";
import { INHALER_COLORS } from "../../../internal/inhaler/INHALER_COLORS";
import { INHALER_DRESS } from "../../../internal/inhaler/INHALER_DRESS";
import { INHALER_REFERENCE } from "../../../internal/inhaler/INHALER_REFERENCE";
import { INHALER_UNITS } from "../../../internal/inhaler/INHALER_UNITS";
import { createInhalerArchetype } from "../../../internal/inhaler/createInhalerArchetype";
import { declareInhalerPart } from "../../../internal/inhaler/declareInhalerPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a metered-dose inhaler. */
export namespace AutoMovieArchetypeInhaler {
  /**
   * A pressurized inhaler with its cap off.
   *
   * It stands on its foot at the origin, its mouthpiece toward `+Z`. A finger
   * presses the `canister` down while the thumb holds against the `rest` and the
   * lips close on the `mouthpiece`. Use `detail: "high"` to show the lips of its
   * sleeve and mouthpiece and the crimp and sunk base of its can.
   *
   * @param params The mass, and any size, build or color the author states.
   * @param seed No dimension is drawn; kept for a caller that seeds every model.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeInhaler.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeInhaler.Affordance,
    AutoMovieArchetypeInhaler.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(createInhalerArchetype(own, seed), detail, INHALER_DRESS);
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
      AutoMovieArchetypeDetail.IOptions {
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
