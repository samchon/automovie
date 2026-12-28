import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { CIGARETTE_COLORS } from "../../../internal/handheld-accessories/CIGARETTE_COLORS";
import type { ISmokingPropDrawParams } from "../../../internal/handheld-accessories/ISmokingPropDrawParams";
import { SMOKING_PROP_DRAW_UNITS } from "../../../internal/handheld-accessories/SMOKING_PROP_DRAW_UNITS";
import type { SmokingPropDrawDimension } from "../../../internal/handheld-accessories/SmokingPropDrawDimension";
import { createCigaretteArchetype } from "../../../internal/handheld-accessories/createCigaretteArchetype";
import { declareCigarettePart } from "../../../internal/table-prop-parts/declareCigarettePart";

/** Declares a cigarette, with its filter and the end that burns. */
export namespace AutoMovieArchetypeCigarette {
  /**
   * Inert cigarette proxy with a pinch, filter contact and lit-end locator.
   *
   * @param params Source location, optional scene ID and explicit dimensions
   *   in metres and kilograms.
   * @param seed Optional stream identity for a surrounding composition.
   * @returns The cigarette declaration.
   */
  export function create(
    params: AutoMovieArchetypeCigarette.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCigarette.Affordance,
    SmokingPropDrawDimension
  > {
    return createCigaretteArchetype(params, seed);
  }

  /**
   * The cigarette as a composable part, the reference one where the author states no other.
   *
   * It lies along `+Z` like that of {@link create}, on the ground instead of about its axis.
   * Another one weighs by its tobacco and filter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCigarettePart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the reference cigarette, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<"length" | "diameter" | "filter", PartMeasure>>> {
    /** Where the fingers hold the paper, a share of it from the filter; 0.17 when absent. */
    readonly pinch?: number;

    /** Mass of the cigarette, kilograms. */
    readonly kg?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    diameter: SMOKING_PROP_DRAW_UNITS.diameter,
    filter: SMOKING_PROP_DRAW_UNITS.filter,
    length: SMOKING_PROP_DRAW_UNITS.length,
    mass: SMOKING_PROP_DRAW_UNITS.mass,
    pinch: SMOKING_PROP_DRAW_UNITS.pinch,
  };

  /** What of a cigarette has a colour of its own. */
  export type Colored = keyof typeof CIGARETTE_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = CIGARETTE_COLORS;

  /** Source location, optional scene ID and authored cigarette dimensions. */
  export interface IParams
    extends
      Pick<
        ISmokingPropDrawParams,
        "location" | "id" | "length" | "diameter" | "filter" | "mass" | "pinch"
      > {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * The affordance ids. The cigarette lies on its side along `+Z`, from the
   * filter's end at `Z = 0` to the lit end at its `length`:
   *
   * - `grip`: the pinch on the paper just beyond the filter, at the share
   *   `pinch` of it, where the fingers hold the cigarette in a precision grip
   *   round its `diameter`. Its frame sits on the
   *   axis with `+Y` up and `+X` along `+Z`; any turn about it is the same
   *   grasp.
   * - `mouth`: the filter's end, a socket the lips take, its `+Y` pointing out
   *   along `-Z`.
   * - `flame`: the lit end, a socket whose `+Y` points out along `+Z`, where a
   *   flame lights it and the ember glows.
   */
  export type Affordance = "flame" | "grip" | "mouth";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "diameter" | "filter" | "length" | "mass" | "pinch";

  /**
   * Reference specimen dimensions in metres and kilograms, for display and for
   * callers without a measured cigarette.
   */
  export const REFERENCE: Readonly<
    Required<Pick<IParams, "length" | "diameter" | "filter" | "mass">>
  > = {
    length: 0.084,
    diameter: 0.0079,
    filter: 0.025,
    mass: 0.0009,
  };
}
